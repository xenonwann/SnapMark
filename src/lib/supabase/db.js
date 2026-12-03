export async function fetchUserProfile(supabase, userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, exam_board, role_demo')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateUserProfile(supabase, userId, { full_name, email, exam_board }) {
  const payload = { id: userId };
  if (full_name !== undefined) payload.full_name = full_name;
  if (email !== undefined) payload.email = email;
  if (exam_board !== undefined) payload.exam_board = exam_board;

  const { data, error } = await supabase
    .from('profiles')
    .upsert(payload, { onConflict: 'id' })
    .select('id, full_name, email, exam_board, role_demo')
    .single();

  if (error) throw error;
  return data;
}

export async function fetchUserFolders(supabase, userId) {
  const [subjectsRes, variantsRes] = await Promise.all([
    supabase
      .from('subject_folders')
      .select('id, name, sort_order')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('paper_folders')
      .select('id, subject_folder_id, name, sort_order')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
  ]);

  if (subjectsRes.error) throw subjectsRes.error;
  if (variantsRes.error) throw variantsRes.error;

  const variantsBySubject = new Map();
  (variantsRes.data || []).forEach((v) => {
    const list = variantsBySubject.get(v.subject_folder_id) || [];
    list.push({ id: v.id, name: v.name });
    variantsBySubject.set(v.subject_folder_id, list);
  });

  return (subjectsRes.data || []).map((s, idx) => ({
    id: s.id,
    name: s.name,
    expanded: idx < 2,
    variants: variantsBySubject.get(s.id) || []
  }));
}

export async function createSubjectFolderDb(supabase, userId, name) {
  const { data: subjectRow, error: subjErr } = await supabase
    .from('subject_folders')
    .insert({ user_id: userId, name })
    .select('id, name')
    .single();

  if (subjErr) throw subjErr;

  const { data: variantRow, error: varErr } = await supabase
    .from('paper_folders')
    .insert({
      user_id: userId,
      subject_folder_id: subjectRow.id,
      name: 'General',
      sort_order: 1
    })
    .select('id, name')
    .single();

  if (varErr) throw varErr;

  return {
    id: subjectRow.id,
    name: subjectRow.name,
    expanded: true,
    variants: [{ id: variantRow.id, name: variantRow.name }]
  };
}

export async function createVariantFolderDb(supabase, userId, subjectFolderId, name) {
  const { data, error } = await supabase
    .from('paper_folders')
    .insert({
      user_id: userId,
      subject_folder_id: subjectFolderId,
      name
    })
    .select('id, name')
    .single();

  if (error) throw error;
  return { id: data.id, name: data.name };
}
