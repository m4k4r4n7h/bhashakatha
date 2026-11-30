import fs from 'node:fs';
import path from 'node:path';

const files = [
  'android/.gitignore',
  'android/gradle.properties',
  'android/app/capacitor.build.gradle',
  'android/app/proguard-rules.pro',
  'android/capacitor.settings.gradle',
  'android/capacitor-cordova-android-plugins/build.gradle',
  'android/capacitor-cordova-android-plugins/cordova.variables.gradle'
];

const comment = /^\s*(\/\/|#|\/\*|\*\/|\*\s)/;

for (const relative of files) {
  const target = path.resolve(process.cwd(), relative);
  if (!fs.existsSync(target)) {
    continue;
  }
  const source = fs.readFileSync(target, 'utf8');
  const cleaned = source.split(/\r?\n/).filter((line) => !comment.test(line)).join('\n');
  if (cleaned !== source) {
    fs.writeFileSync(target, cleaned);
  }
}
