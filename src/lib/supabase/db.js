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

  return {
    id: subjectRow.id,
    name: subjectRow.name,
    expanded: true,
    variants: []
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

export async function deleteSubjectFolderDb(supabase, userId, subjectFolderId) {
  const { error: subErr } = await supabase
    .from('submissions')
    .delete()
    .eq('user_id', userId)
    .eq('subject_folder_id', subjectFolderId);

  if (subErr) throw subErr;

  const { error: folderErr } = await supabase
    .from('subject_folders')
    .delete()
    .eq('user_id', userId)
    .eq('id', subjectFolderId);

  if (folderErr) throw folderErr;
}

export async function deleteVariantFolderDb(supabase, userId, paperFolderId) {
  const { error: subErr } = await supabase
    .from('submissions')
    .delete()
    .eq('user_id', userId)
    .eq('paper_folder_id', paperFolderId);

  if (subErr) throw subErr;

  const { error: varErr } = await supabase
    .from('paper_folders')
    .delete()
    .eq('user_id', userId)
    .eq('id', paperFolderId);

  if (varErr) throw varErr;
}

export async function renameSubjectFolderDb(supabase, userId, subjectFolderId, name) {
  const { data, error } = await supabase
    .from('subject_folders')
    .update({ name })
    .eq('user_id', userId)
    .eq('id', subjectFolderId)
    .select('id, name')
    .single();

  if (error) throw error;
  return data;
}

export async function renameVariantFolderDb(supabase, userId, paperFolderId, name) {
  const { data, error } = await supabase
    .from('paper_folders')
    .update({ name })
    .eq('user_id', userId)
    .eq('id', paperFolderId)
    .select('id, name')
    .single();

  if (error) throw error;
  return data;
}
