import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Read .env.local manually
const envPath = path.join(process.cwd(), 'web', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');

let SUPABASE_URL = '';
let SUPABASE_SERVICE_KEY = '';

envContent.split('\n').forEach(line => {
  if (line.startsWith('NEXT_PUBLIC_SUPABASE_URL=')) SUPABASE_URL = line.split('=')[1].trim();
  if (line.startsWith('SUPABASE_SERVICE_ROLE_KEY=')) SUPABASE_SERVICE_KEY = line.split('=')[1].trim();
});

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const BUCKET_NAME = 'downloads';

async function main() {
  console.log('Checking if bucket exists...');
  const { data: buckets } = await supabase.storage.listBuckets();
  const bucketExists = buckets?.find(b => b.name === BUCKET_NAME);

  if (!bucketExists) {
    console.log(`Creating bucket ${BUCKET_NAME}...`);
    const { data, error } = await supabase.storage.createBucket(BUCKET_NAME, {
      public: true,
      allowedMimeTypes: ['application/zip', 'application/x-msdownload', 'application/octet-stream'],
    });
    if (error) throw error;
  } else {
    // Ensure it's public
    await supabase.storage.updateBucket(BUCKET_NAME, { public: true });
  }

  // Upload Extension
  const extPath = path.join(process.cwd(), 'chrome-extension', 'synccanvas-extension.zip');
  if (fs.existsSync(extPath)) {
    console.log('Uploading Chrome Extension...');
    const fileBuf = fs.readFileSync(extPath);
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload('synccanvas-extension.zip', fileBuf, { upsert: true, contentType: 'application/zip' });
    if (error) throw error;
    console.log('Extension uploaded successfully!');
  }

  // Upload Desktop MSI (need to find the exact name)
  const desktopMsiDir = path.join(process.cwd(), 'desktop', 'src-tauri', 'target', 'release', 'bundle', 'msi');
  if (fs.existsSync(desktopMsiDir)) {
    const files = fs.readdirSync(desktopMsiDir);
    const msiFile = files.find(f => f.endsWith('.msi'));
    if (msiFile) {
      console.log(`Uploading Desktop App: ${msiFile} as synccanvas-desktop.msi...`);
      const fileBuf = fs.readFileSync(path.join(desktopMsiDir, msiFile));
      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload('synccanvas-desktop.msi', fileBuf, { upsert: true, contentType: 'application/x-msdownload' });
      if (error) throw error;
      console.log('Desktop app uploaded successfully!');
      
      const msiUrl = supabase.storage.from(BUCKET_NAME).getPublicUrl('synccanvas-desktop.msi').data.publicUrl;
      console.log('Desktop URL:', msiUrl);
    }
  }

  // Upload Placeholder Mobile APK to prevent 404
  console.log('Uploading Placeholder Mobile APK...');
  const dummyApkContent = Buffer.from('This is a placeholder APK. Please replace it with the real build from Expo EAS.');
  const { error: apkError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload('synccanvas-mobile.apk', dummyApkContent, { upsert: true, contentType: 'application/octet-stream' });
  if (apkError) throw apkError;
  console.log('Placeholder APK uploaded successfully!');
  
  const extUrl = supabase.storage.from(BUCKET_NAME).getPublicUrl('synccanvas-extension.zip').data.publicUrl;
  const apkUrl = supabase.storage.from(BUCKET_NAME).getPublicUrl('synccanvas-mobile.apk').data.publicUrl;
  console.log('Extension URL:', extUrl);
  console.log('Mobile APK URL:', apkUrl);
}

main().catch(console.error);
