/* global jest */
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

// Screens are rendered outside a navigator in unit tests; navigation calls are recorded instead.
jest.mock('expo-router', () => {
  const router = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), setParams: jest.fn(), canGoBack: jest.fn(() => true) };
  const Screen = () => null;
  return {
    __router: router,
    useRouter: () => router,
    router,
    useLocalSearchParams: jest.fn(() => ({})),
    useNavigation: () => ({ addListener: jest.fn(() => jest.fn()), dispatch: jest.fn() }),
    Stack: Object.assign(() => null, { Screen }),
    Redirect: () => null,
    Link: ({ children }) => children,
  };
});
