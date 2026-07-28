import React from 'react';
import { createRoot } from 'react-dom/client';

const UndefinedComponent = undefined;

const App = () => {
  return <div><UndefinedComponent /></div>;
};

const root = createRoot(document.createElement('div'));
root.render(<App />);