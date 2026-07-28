import { loadEnvConfig } from '@next/env';
loadEnvConfig(process.cwd());
console.log('RESEND_API_KEY:', process.env.RESEND_API_KEY);
