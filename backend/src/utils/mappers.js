function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    branch: row.branch ?? null,
    graduationYear: row.graduation_year ?? null,
    skills: row.skills || [],
    resumeUrl: row.resume_url ?? null,
    batch: row.batch ?? null,
    company: row.company ?? null,
    designation: row.designation ?? null,
    linkedinUrl: row.linkedin_url ?? null,
    createdAt: row.created_at ?? null,
  };
}

function mapJob(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    description: row.description,
    applyUrl: row.apply_url ?? null,
    deadline: row.deadline ?? null,
    status: row.status,
    postedBy: row.poster?.name || row.posted_by_name || row.postedBy || null,
    applied: Boolean(row.applied),
    createdAt: row.created_at,
  };
}

function mapNotification(row) {
  return {
    id: row.id,
    type: row.type,
    message: row.message,
    link: row.link,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

module.exports = { mapUser, mapJob, mapNotification };
