import { registerRootComponent } from 'expo';
import { BackgroundTaskResult } from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import App from './App';
import { getProductionRuntime } from './src/runtime/productionRuntime';
import { defineProductionBackgroundTask } from './src/sync/backgroundSyncTask';

// Defined synchronously in the global scope so headless background launches
// (when no React component is mounted) still find the task.
defineProductionBackgroundTask(
  {
    defineTask: (name, executor) => TaskManager.defineTask(name, executor),
  },
  {
    run: async () => (await getProductionRuntime()).refresh(),
  },
  {
    Success: BackgroundTaskResult.Success,
    Failed: BackgroundTaskResult.Failed,
  },
);

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
