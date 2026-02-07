
import { createClient } from '@supabase/supabase-js';

// استخدام الروابط مباشرة لتجنب أي مشاكل في قراءة متغيرات البيئة
const SUPABASE_URL = 'https://unchjkzsfzugexfxawnc.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVuY2hqa3pzZnp1Z2V4Znhhd25jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0NjgwOTksImV4cCI6MjA4NjA0NDA5OX0.DDvtVXIsO5WXfN0DNsEAZd0pTIst65DxkoQ6ZujJUZc';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  }
});

export const uploadFile = async (file: File): Promise<string | null> => {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
    
    const { error } = await supabase.storage
      .from('uploads')
      .upload(fileName, file);

    if (error) {
      console.error('Upload Error:', error);
      return null;
    }

    const { data } = supabase.storage
      .from('uploads')
      .getPublicUrl(fileName);

    return data.publicUrl;
  } catch (err) {
    console.error('Upload Exception:', err);
    return null;
  }
};
