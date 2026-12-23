/** Creates the emulator's settings from the examples, without replacing any you have changed. */
import { constants, copyFile } from 'node:fs/promises';

for (const file of ['functions/.env.local', 'functions/.secret.local']) {
  await copyFile(`${file}.example`, file, constants.COPYFILE_EXCL).catch((error) => {
    if (error.code !== 'EEXIST') throw error;
  });
}
