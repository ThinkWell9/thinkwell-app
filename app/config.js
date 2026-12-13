// 배포 설정. anon 키는 공개용(브라우저에 들어가도 되는 키). 데이터는 로그인한 사람의 권한(RLS)만큼만 보임.
window.APP_CONFIG = {
  url: "https://yecraasvpagrnuymcnzk.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InllY3JhYXN2cGFncm51eW1jbnprIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwMDQzNDMsImV4cCI6MjExMjU4MDM0M30.GPYFDRe2gHQuE3bip9_UGDDYHQJkIGjZmk-p6mYK3VQ", // Supabase > Project Settings > API Keys > anon public (또는 publishable)
};
