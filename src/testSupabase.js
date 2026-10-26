import { supabase } from './supabase';

async function testConnection() {
  const { data, error } = await supabase
    .from('universities')
    .select('id')
    .limit(1);

  if (error) {
    console.error('Supabase test failed:', error.message);
  } else {
    console.log('Supabase connection successful!', data);
  }
}

testConnection();