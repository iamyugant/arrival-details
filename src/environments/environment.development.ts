/** Local emulators. The `demo-` prefix stops Firebase from ever reaching a real project. */
export const environment = {
  useEmulators: true,
  firebase: {
    apiKey: 'demo-key',
    authDomain: 'demo-arrival-details.firebaseapp.com',
    projectId: 'demo-arrival-details',
    appId: 'demo-app',
  },
};
