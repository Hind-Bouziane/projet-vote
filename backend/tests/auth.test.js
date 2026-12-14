import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/server.js';
import User from '../src/models/User.js';
import AuditLog from '../src/models/AuditLog.js';

const TEST_MONGODB_URI = 'mongodb://localhost:27017/vote_emsi_test';

describe('Tests d\'authentification et sécurité (Semaine 1)', () => {
  beforeAll(async () => {
    await mongoose.connect(TEST_MONGODB_URI);
    await User.deleteMany({});
    await AuditLog.deleteMany({});

    const adminHash = await User.hacherMotDePasse('Admin@2026');
    const studentHash = await User.hacherMotDePasse('Emsi@2026');

    await User.create([
      {
        matricule: 'TEST-ADMIN',
        nom: 'Admin',
        prenom: 'Test',
        filiere: 'Administration',
        classe: 'STAFF',
        passwordHash: adminHash,
        role: 'admin',
        mustChangePassword: true,
      },
      {
        matricule: 'R-2026-0091',
        nom: 'Alami',
        prenom: 'Youssef',
        filiere: 'IIR',
        classe: '4IIR-G1',
        passwordHash: studentHash,
        role: 'student',
        mustChangePassword: true,
      },
    ]);
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  test('1. Connexion réussie d\'un étudiant (cookie httpOnly + pas de passwordHash)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ matricule: 'R-2026-0091', password: 'Emsi@2026' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.matricule).toBe('R-2026-0091');
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.mustChangePassword).toBe(true);
    expect(res.body.user.passwordHash).toBeUndefined();

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies.some((c) => c.startsWith('token=') && c.includes('HttpOnly'))).toBe(true);
  });

  test('2. Accès interdit (403) si un étudiant tente une route admin', async () => {
    const agent = request.agent(app);

    // Connexion en tant qu'étudiant
    const loginRes = await agent
      .post('/api/auth/login')
      .send({ matricule: 'R-2026-0091', password: 'Emsi@2026' });
    expect(loginRes.statusCode).toBe(200);

    // Tentative d'accès à l'import CSV admin
    const adminRes = await agent.post('/api/admin/users/import');
    expect(adminRes.statusCode).toBe(403);
    expect(adminRes.body.success).toBe(false);
  });

  test('3. Changement de mot de passe obligatoire met mustChangePassword à false', async () => {
    const agent = request.agent(app);

    await agent
      .post('/api/auth/login')
      .send({ matricule: 'TEST-ADMIN', password: 'Admin@2026' });

    const res = await agent.patch('/api/auth/change-password').send({
      currentPassword: 'Admin@2026',
      newPassword: 'NewAdminPassword@2026',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.mustChangePassword).toBe(false);
  });

  test('4. Mauvais mot de passe renvoie 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ matricule: 'R-2026-0091', password: 'MauvaisPassword' });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('5. Blocage après trop de tentatives de connexion (Rate Limiting 429)', async () => {
    // Nous avons déjà fait 4 requêtes /login depuis la même IP dans les tests précédents
    // On envoie des tentatives jusqu'à déclencher le statut 429 (max 5 par fenêtre)
    let rateLimitedResponse = null;

    for (let i = 0; i < 6; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ matricule: 'R-2026-0091', password: 'WrongPassword' });

      if (res.statusCode === 429) {
        rateLimitedResponse = res;
        break;
      }
    }

    expect(rateLimitedResponse).not.toBeNull();
    expect(rateLimitedResponse.statusCode).toBe(429);
    expect(rateLimitedResponse.body.success).toBe(false);
  });
});
