
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export default function SupabaseTest() {
  const [result, setResult] = useState('Testing connection...');

  useEffect(() => {
    async function testConnection() {
      const { data, error } = await supabase
        .from('universities')
        .select('id')
        .limit(1);

      if (error) {
        setResult(`Connection failed: ${error.message}`);
      } else {
        setResult(
          `Connected successfully! Rows returned: ${data.length}`
        );
      }
    }

    testConnection();
  }, []);

  return (
    <div style={{ padding: '24px', fontFamily: 'Arial' }}>
      <h2>UniGlobe — Supabase Connection Test</h2>
      <p>{result}</p>
    </div>
  );
}
