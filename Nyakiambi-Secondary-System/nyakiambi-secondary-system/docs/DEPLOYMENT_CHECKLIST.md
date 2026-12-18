# Deployment checklist
- [ ] Create PostgreSQL database.
- [ ] Configure Render environment variables.
- [ ] Run db:init and seed:admin once.
- [ ] Deploy API and verify /health.
- [ ] Deploy Vercel frontend with VITE_API_BASE_URL.
- [ ] Set Render FRONTEND_ORIGIN to exact Vercel origin.
- [ ] Test every role and key workflows.
- [ ] Migrate existing live records and verify before cutover.
- [ ] Enable database backups.
