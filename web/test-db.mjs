import { createClient } from '@supabase/supabase-js';

const url = 'https://wwkjbojphrpkeqwybqml.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind3a2pib2pwaHJwa2Vxd3licW1sIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NTA0Njk2MywiZXhwIjoyMTAwNjIyOTYzfQ.jFzyT2nU0nkUhmHIt4tx__WrBDh2Fszkr5tpIyoiX0M';

const supabaseAdmin = createClient(url, key);

async function test() {
  const { data, error } = await supabaseAdmin
    .from('two_factor_codes')
    .select('*')
    .limit(1);

  if (error) {
    console.error('Error fetching:', error);
  } else {
    console.log('Success fetching:', data);
  }
}

test();
