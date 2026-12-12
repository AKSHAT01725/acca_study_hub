assets/vendor/cloud.bundle.js is built from cloud.entry.js. You only need to rebuild if you change cloud.entry.js:
  npm init -y && npm i firebase esbuild
  cp cloud.entry.js entry.js
  npx esbuild entry.js --bundle --minify --format=iife --outfile=../../assets/vendor/cloud.bundle.js
