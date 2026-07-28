import express from "express";
import path from "path";
import { db } from "./src/db/index.ts";
import { documents } from "./src/db/schema.ts";
import { eq, sql } from "drizzle-orm";

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  app.use(express.json({ limit: '50mb' }));

  // Helper functions for Deep Merging and Field processing (increments, array unions, etc.)
  function processFields(currentVal: any, updateVal: any): any {
    if (updateVal && typeof updateVal === 'object') {
      if (updateVal.__type === 'increment') {
        const base = typeof currentVal === 'number' ? currentVal : 0;
        return base + updateVal.value;
      }
      if (updateVal.__type === 'arrayUnion') {
        const base = Array.isArray(currentVal) ? currentVal : [];
        const toAdd = Array.isArray(updateVal.value) ? updateVal.value : [];
        const newArr = [...base];
        for (const item of toAdd) {
          if (!newArr.some(x => JSON.stringify(x) === JSON.stringify(item))) {
            newArr.push(item);
          }
        }
        return newArr;
      }
      if (updateVal.__type === 'arrayRemove') {
        const base = Array.isArray(currentVal) ? currentVal : [];
        const toRemove = Array.isArray(updateVal.value) ? updateVal.value : [];
        return base.filter(item => !toRemove.some(x => JSON.stringify(x) === JSON.stringify(item)));
      }
    }
    return updateVal;
  }

  function mergeDeep(target: any, source: any): any {
    if (!target || typeof target !== 'object') target = {};
    const output = { ...target };
    
    for (const key of Object.keys(source)) {
      const newVal = source[key];
      if (newVal && typeof newVal === 'object' && newVal.__type) {
        output[key] = processFields(target[key], newVal);
      } else if (newVal && typeof newVal === 'object' && !Array.isArray(newVal)) {
        output[key] = mergeDeep(target[key], newVal);
      } else {
        output[key] = newVal;
      }
    }
    return output;
  }

  // Resilient SQL execution retry wrapper
  async function runWithRetry<T>(operation: () => Promise<T>, customRetries?: number): Promise<T> {
    const delays = [100, 300, 750, 1500, 2500, 3000, 3000, 3000, 3000, 4000];
    const totalRetries = customRetries ?? delays.length;
    let lastError: any;
    
    for (let attempt = 1; attempt <= totalRetries; attempt++) {
      try {
        return await operation();
      } catch (error: any) {
        lastError = error;
        const errMsg = String(error?.message || '');
        const causeMsg = String(error?.cause?.message || '');
        const origMsg = String(error?.originalError?.message || '');
        const stackStr = String(error?.stack || '');
        const errCode = String(error?.code || error?.cause?.code || '');
        
        const combinedText = `${errMsg} ${causeMsg} ${origMsg} ${stackStr}`.toLowerCase();
        
        const isConnectionError = 
          combinedText.includes('terminated') ||
          combinedText.includes('connection') ||
          combinedText.includes('econnreset') ||
          combinedText.includes('timeout') ||
          combinedText.includes('socket') ||
          combinedText.includes('closed') ||
          combinedText.includes('handshake') ||
          combinedText.includes('epipe') ||
          errCode === '57014' || 
          errCode === '08006' || 
          errCode === '08001' || 
          errCode === '08004' || 
          errCode === '08P01';
        
        if (isConnectionError && attempt < totalRetries) {
          const currentDelay = delays[attempt - 1] ?? 3000;
          console.log(`[DB Retry] SQL database transient reconnection step ${attempt}/${totalRetries}. Retrying in ${currentDelay}ms... (Error: ${errMsg})`);
          
          try {
            const { recreatePoolOnFailure } = await import("./src/db/index.ts");
            await recreatePoolOnFailure();
          } catch (reErr) {
            console.error('Failed to clear client pool:', reErr);
          }

          await new Promise(resolve => setTimeout(resolve, currentDelay));
          continue;
        }
        throw error;
      }
    }
    throw lastError;
  }

  async function upsertDoc(pathStr: string, collectionPath: string, data: any, merge = false) {
    let finalData = data;
    if (merge) {
      const existing = await runWithRetry(() => db.select().from(documents).where(eq(documents.path, pathStr)).limit(1));
      if (existing.length > 0) {
        finalData = mergeDeep(existing[0].data, data);
      }
    }
    await runWithRetry(() => db.insert(documents)
      .values({
        path: pathStr,
        collectionPath,
        data: finalData,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: documents.path,
        set: {
          data: finalData,
          updatedAt: new Date(),
        },
      }));
  }

  // --- API ROUTES ---

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post('/api/db/getDoc', async (req, res) => {
    try {
      const { path: pathStr } = req.body;
      if (!pathStr) return res.status(400).json({ error: 'Missing path' });
      const result = await runWithRetry(() => db.select().from(documents).where(eq(documents.path, pathStr)).limit(1));
      if (result.length === 0) {
        return res.json(null);
      }
      return res.json({ id: pathStr.split('/').pop(), ...result[0].data as any });
    } catch (error: any) {
      console.error('Error in getDoc:', error);
      return res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/db/getDocs', async (req, res) => {
    try {
      const { collectionPath, whereClause } = req.body;
      if (!collectionPath) return res.status(400).json({ error: 'Missing collectionPath' });
      const result = await runWithRetry(() => db.select().from(documents).where(eq(documents.collectionPath, collectionPath)));
      let docs = result.map(d => ({ id: d.path.split('/').pop(), ...d.data as any }));
      if (whereClause) {
        const [field, op, val] = whereClause;
        if (op === '==') {
          docs = docs.filter((d: any) => d[field] === val);
        }
      }
      return res.json(docs);
    } catch (error: any) {
      console.error('Error in getDocs:', error);
      return res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/db/setDoc', async (req, res) => {
    try {
      const { path: pathStr, collectionPath, data, merge } = req.body;
      if (!pathStr || !collectionPath || !data) {
        return res.status(400).json({ error: 'Missing path, collectionPath, or data' });
      }
      await upsertDoc(pathStr, collectionPath, data, merge);
      return res.json({ success: true });
    } catch (error: any) {
      console.error('Error in setDoc:', error);
      return res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/db/updateDoc', async (req, res) => {
    try {
      const { path: pathStr, data } = req.body;
      if (!pathStr || !data) {
        return res.status(400).json({ error: 'Missing path or data' });
      }
      const existing = await runWithRetry(() => db.select().from(documents).where(eq(documents.path, pathStr)).limit(1));
      const existingData = existing.length > 0 ? existing[0].data : {};
      const finalData = mergeDeep(existingData, data);
      
      const pathParts = pathStr.split('/');
      pathParts.pop();
      const collectionPath = pathParts.join('/');

      await runWithRetry(() => db.insert(documents)
        .values({
          path: pathStr,
          collectionPath,
          data: finalData,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: documents.path,
          set: {
            data: finalData,
            updatedAt: new Date(),
          },
        }));
      return res.json({ success: true });
    } catch (error: any) {
      console.error('Error in updateDoc:', error);
      return res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/db/deleteDoc', async (req, res) => {
    try {
      const { path: pathStr } = req.body;
      if (!pathStr) return res.status(400).json({ error: 'Missing path' });
      await runWithRetry(() => db.delete(documents).where(eq(documents.path, pathStr)));
      return res.json({ success: true });
    } catch (error: any) {
      console.error('Error in deleteDoc:', error);
      return res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/db/writeBatch', async (req, res) => {
    try {
      const { operations } = req.body;
      if (!operations || !Array.isArray(operations)) {
        return res.status(400).json({ error: 'Missing or invalid operations array' });
      }
      
      for (const op of operations) {
        if (op.type === 'set') {
          await upsertDoc(op.path, op.collectionPath, op.data, op.merge);
        } else if (op.type === 'update') {
          const existing = await runWithRetry(() => db.select().from(documents).where(eq(documents.path, op.path)).limit(1));
          const existingData = existing.length > 0 ? existing[0].data : {};
          const finalData = mergeDeep(existingData, op.data);
          const pathParts = op.path.split('/');
          pathParts.pop();
          const collectionPath = pathParts.join('/');
          
          await runWithRetry(() => db.insert(documents)
            .values({
              path: op.path,
              collectionPath,
              data: finalData,
              updatedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: documents.path,
              set: {
                data: finalData,
                updatedAt: new Date(),
              },
            }));
        } else if (op.type === 'delete') {
          await runWithRetry(() => db.delete(documents).where(eq(documents.path, op.path)));
        }
      }
      return res.json({ success: true });
    } catch (error: any) {
      console.error('Error in writeBatch:', error);
      return res.status(500).json({ error: error.message });
    }
  });

  // --- VITE MIDDLEWARE SETUP ---

  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
