export const db = {} as any; // dummy db ref

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

// User Mock Auth Class
class MockAuth {
  private listeners: ((user: any) => void)[] = [];
  public currentUser: any = null;

  constructor() {
    const saved = localStorage.getItem('pos_current_user_session');
    if (saved) {
      try {
        this.currentUser = JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing user session:', e);
      }
    }
  }

  onAuthStateChanged(callback: (user: any) => void) {
    this.listeners.push(callback);
    callback(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  setCurrentUser(user: any) {
    this.currentUser = user;
    if (user) {
      localStorage.setItem('pos_current_user_session', JSON.stringify(user));
    } else {
      localStorage.removeItem('pos_current_user_session');
    }
    this.listeners.forEach(l => l(this.currentUser));
  }

  signOut() {
    this.setCurrentUser(null);
    return Promise.resolve();
  }
}

export const auth = new MockAuth();

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: true,
    },
    operationType,
    path
  };
  console.error('Data Sync / Database Error: ', JSON.stringify(errInfo));
  if (['write', 'create', 'update', 'delete'].includes(operationType)) {
    alert('Error al guardar los datos en la base de datos de PostgreSQL.');
  }
  throw new Error(JSON.stringify(errInfo));
}

// Database Query Adapter
export class Query {
  constructor(public collectionPath: string, public filters: any[] = []) {}
}

export function collection(database: any, ...pathSegments: string[]): any {
  return pathSegments.join('/');
}

export function doc(database: any, ...pathSegments: string[]): any {
  return pathSegments.join('/');
}

export function query(colPath: string, ...queryConstraints: any[]) {
  const q = new Query(colPath);
  for (const constraint of queryConstraints) {
    if (constraint && constraint.type === 'where') {
      q.filters.push(constraint.filter);
    }
  }
  return q;
}

export function where(field: string, op: string, val: any) {
  return { type: 'where', filter: [field, op, val] };
}

export function orderBy(field: string, direction?: string) {
  return { type: 'orderBy', field, direction };
}

export function limit(count: number) {
  return { type: 'limit', count };
}

// Sentinel values
export function increment(value: number) {
  return { __type: 'increment', value };
}

export function arrayUnion(...value: any[]) {
  return { __type: 'arrayUnion', value };
}

export function arrayRemove(...value: any[]) {
  return { __type: 'arrayRemove', value };
}

// Fetch database records
export async function getDoc(docPath: string) {
  try {
    const res = await fetch('/api/db/getDoc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: docPath })
    });
    if (!res.ok) {
      const err = new Error(`HTTP error ${res.status}`) as any;
      err.code = 'unavailable';
      throw err;
    }
    const docVal = await res.json();
    return {
      exists: () => docVal !== null,
      id: docPath.split('/').pop() || '',
      data: () => docVal,
    };
  } catch (error: any) {
    console.error('getDoc failed:', error);
    const err = error instanceof Error ? error : new Error(String(error));
    if (!(err as any).code) {
      (err as any).code = 'unavailable';
    }
    throw err;
  }
}

export async function getDocs(colQuery: string | Query) {
  try {
    const colPath = typeof colQuery === 'string' ? colQuery : colQuery.collectionPath;
    const filter = typeof colQuery === 'string' ? undefined : colQuery.filters[0];
    
    const res = await fetch('/api/db/getDocs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collectionPath: colPath, whereClause: filter })
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const docs = await res.json();
    return {
      docs: docs.map((d: any) => ({
        id: d.id,
        data: () => d,
        ref: d.id,
      })),
      empty: docs.length === 0,
    };
  } catch (error) {
    console.error('getDocs failed:', error);
    return { docs: [], empty: true };
  }
}

export const getDocFromServer = getDoc;

// Realtime listeners
interface ActiveListener {
  target: string | Query;
  onNext: (snapshot: any) => void;
  onError?: (error: any) => void;
  timer: any;
}

const activeListeners = new Set<ActiveListener>();

function triggerListenersForPath(docPath: string, collectionPath: string) {
  for (const listener of activeListeners) {
    const isCollectionMatch = typeof listener.target === 'string'
      ? (listener.target === collectionPath || listener.target === docPath)
      : (listener.target.collectionPath === collectionPath);
      
    if (isCollectionMatch) {
      setTimeout(() => fetchListenerData(listener), 50);
    }
  }
}

async function fetchListenerData(listener: ActiveListener) {
  try {
    if (typeof listener.target === 'string') {
      const pathStr = listener.target;
      const pathParts = pathStr.split('/');
      
      if (pathParts.length % 2 === 0) {
        // Document path
        const res = await fetch('/api/db/getDoc', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: pathStr })
        });
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const docVal = await res.json();
        listener.onNext({
          exists: () => docVal !== null,
          id: pathParts[pathParts.length - 1],
          data: () => docVal,
        });
      } else {
        // Collection path
        const res = await fetch('/api/db/getDocs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ collectionPath: pathStr })
        });
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const docs = await res.json();
        listener.onNext({
          docs: docs.map((d: any) => ({
            id: d.id,
            data: () => d,
            ref: d.id,
          })),
          empty: docs.length === 0,
        });
      }
    } else {
      // Query path
      const queryObj = listener.target;
      const filter = queryObj.filters[0];
      const res = await fetch('/api/db/getDocs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ collectionPath: queryObj.collectionPath, whereClause: filter })
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const docs = await res.json();
      listener.onNext({
        docs: docs.map((d: any) => ({
          id: d.id,
          data: () => d,
          ref: d.id,
        })),
        empty: docs.length === 0,
      });
    }
  } catch (error: any) {
    console.warn('onSnapshot live update note:', error?.message || error);
    if (listener.onError) listener.onError(error);
  }
}

export function onSnapshot(
  target: any,
  onNext: (snapshot: any) => void,
  onError?: (error: any) => void
) {
  const listener: ActiveListener = {
    target,
    onNext,
    onError,
    timer: null,
  };
  
  activeListeners.add(listener);
  fetchListenerData(listener);
  
  listener.timer = setInterval(() => {
    fetchListenerData(listener);
  }, 12000);
  
  return () => {
    clearInterval(listener.timer);
    activeListeners.delete(listener);
  };
}

// Database Mutations
export async function setDoc(docPath: string, data: any, options?: { merge?: boolean }) {
  try {
    const pathParts = docPath.split('/');
    pathParts.pop();
    const collectionPath = pathParts.join('/');
    
    const res = await fetch('/api/db/setDoc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: docPath, collectionPath, data, merge: options?.merge })
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    
    triggerListenersForPath(docPath, collectionPath);
    return { success: true };
  } catch (error) {
    console.error('setDoc failed:', error);
    throw error;
  }
}

export async function updateDoc(docPath: string, data: any) {
  try {
    const res = await fetch('/api/db/updateDoc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: docPath, data })
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    
    const pathParts = docPath.split('/');
    pathParts.pop();
    const collectionPath = pathParts.join('/');
    triggerListenersForPath(docPath, collectionPath);
    return { success: true };
  } catch (error) {
    console.error('updateDoc failed:', error);
    throw error;
  }
}

export async function deleteDoc(docPath: string) {
  try {
    const res = await fetch('/api/db/deleteDoc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: docPath })
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    
    const pathParts = docPath.split('/');
    pathParts.pop();
    const collectionPath = pathParts.join('/');
    triggerListenersForPath(docPath, collectionPath);
    return { success: true };
  } catch (error) {
    console.error('deleteDoc failed:', error);
    throw error;
  }
}

// Batched operations
class Batch {
  private operations: any[] = [];
  
  set(docPath: string, data: any, options?: { merge?: boolean }) {
    const pathParts = docPath.split('/');
    pathParts.pop();
    const collectionPath = pathParts.join('/');
    this.operations.push({ type: 'set', path: docPath, collectionPath, data, merge: options?.merge });
  }
  
  update(docPath: string, data: any) {
    this.operations.push({ type: 'update', path: docPath, data });
  }
  
  delete(docPath: string) {
    this.operations.push({ type: 'delete', path: docPath });
  }
  
  async commit() {
    try {
      const res = await fetch('/api/db/writeBatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operations: this.operations })
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      
      const collectionPaths = new Set<string>();
      for (const op of this.operations) {
        if (op.collectionPath) {
          collectionPaths.add(op.collectionPath);
        } else {
          const parts = op.path.split('/');
          parts.pop();
          collectionPaths.add(parts.join('/'));
        }
      }
      for (const colPath of collectionPaths) {
        triggerListenersForPath('', colPath);
      }
    } catch (error) {
      console.error('Batch commit failed:', error);
      throw error;
    }
  }
}

export function writeBatch(database: any) {
  return new Batch();
}

export function onAuthStateChanged(authInstance: any, callback: (user: any) => void) {
  return authInstance.onAuthStateChanged(callback);
}

export function logout() {
  return auth.signOut();
}
