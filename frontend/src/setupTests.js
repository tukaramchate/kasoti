// Runs before every frontend test (CRA picks this file up automatically)
import '@testing-library/jest-dom';

// react-dom 18.3 warns that @testing-library/react 13 uses the old act() API.
// It's harmless noise, so filter just that message.
const originalError = console.error;
console.error = (msg, ...args) => {
  if (typeof msg === 'string' && msg.includes('ReactDOMTestUtils.act')) return;
  originalError(msg, ...args);
};

beforeEach(() => {
  localStorage.clear();
});
