import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/server.js';
import User from '../src/models/User.js';
import Election from '../src/models/Election.js';
import Candidate from '../src/models/Candidate.js';
import Voter from '../src/models/Voter.js';
import Vote from '../src/models/Vote.js';

const TEST_MONGODB_URI = 'mongodb://localhost:27017/vote_emsi_vote_test';

describe('Tests du vote secret et anti-double vote (Semaine 2)', () => {
  let electionOuverte;
  let candidat1;

  beforeAll(async () => {
    await mongoose.connect(TEST_MONGODB_URI);
    await mongoose.connection.dropDatabase();

    // S'assurer que l'index unique composé sur voters est bien créé
    await Voter.syncIndexes();

    const studentHash = await User.hacherMotDePasse('Emsi@2026');
    await User.create({
      matricule: 'C-2026-0091',
      nom: 'Bennani',
      prenom: 'Salma',
      filiere: 'IIR',
      classe: '4IIR-DDSI',
      groupe: 'G1',
      passwordHash: studentHash,
      role: 'student',
      mustChangePassword: false,
    });

    electionOuverte = await Election.create({
      titre: 'Élection BDE Test',
      statut: 'ouvert',
      eligibilite: { type: 'filiere', valeur: 'IIR' },
    });

    candidat1 = await Candidate.create({
      electionId: electionOuverte._id,
      nom: 'Liste Innovation',
      programme: 'Hackathons',
    });
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  test('1. Vote réussi : enregistre dans voters et votes (SANS userId dans votes)', async () => {
    const agent = request.agent(app);

    const loginRes = await agent
      .post('/api/auth/login')
      .send({ matricule: 'C-2026-0091', password: 'Emsi@2026' });
    expect(loginRes.statusCode).toBe(200);

    const voteRes = await agent
      .post(`/api/elections/${electionOuverte._id}/vote`)
      .send({ candidateId: candidat1._id.toString() });

    expect(voteRes.statusCode).toBe(201);
    expect(voteRes.body.success).toBe(true);

    // Vérification NoSQL : le bulletin dans `votes` ne contient aucun userId
    const voteDoc = await Vote.findOne({ electionId: electionOuverte._id }).lean();
    expect(voteDoc).not.toBeNull();
    expect(voteDoc.userId).toBeUndefined();
    expect(voteDoc.candidateId.toString()).toBe(candidat1._id.toString());

    // Vérification `voters` : l'émargement est enregistré
    const voterCount = await Voter.countDocuments({ electionId: electionOuverte._id });
    expect(voterCount).toBe(1);
  });

  test('2. Double vote bloqué par l\'index unique composé (409 Conflict)', async () => {
    const agent = request.agent(app);

    await agent
      .post('/api/auth/login')
      .send({ matricule: 'C-2026-0091', password: 'Emsi@2026' });

    const secondVoteRes = await agent
      .post(`/api/elections/${electionOuverte._id}/vote`)
      .send({ candidateId: candidat1._id.toString() });

    expect(secondVoteRes.statusCode).toBe(409);
    expect(secondVoteRes.body.success).toBe(false);

    // Vérifier qu'aucun second bulletin n'a été inséré
    const voteCount = await Vote.countDocuments({ electionId: electionOuverte._id });
    expect(voteCount).toBe(1);
  });

  test('3. Vote refusé si dateDebut est dans le futur (400)', async () => {
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ matricule: 'C-2026-0091', password: 'Emsi@2026' });

    const demain = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const electionFuture = await Election.create({
      titre: 'Scrutin futur',
      statut: 'ouvert',
      dateDebut: demain,
      eligibilite: { type: 'groupe', valeur: '4IIR-DDSI|G1' },
    });
    const candFuture = await Candidate.create({
      electionId: electionFuture._id,
      nom: 'Candidat Futur',
    });

    const res = await agent
      .post(`/api/elections/${electionFuture._id}/vote`)
      .send({ candidateId: candFuture._id.toString() });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('4. Vote refusé si étudiant hors combinaison Campus+Filière+Groupe ciblée (403)', async () => {
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ matricule: 'C-2026-0091', password: 'Emsi@2026' });

    const electionAutreGroupe = await Election.create({
      titre: 'Délégué Casa 4IIR-DDSI G2 uniquement',
      statut: 'ouvert',
      eligibilite: { campus: 'C', filiere: 'IIR', classe: '4IIR-DDSI', groupe: 'G2' },
    });
    const candG2 = await Candidate.create({
      electionId: electionAutreGroupe._id,
      nom: 'Candidat G2',
    });

    const res = await agent
      .post(`/api/elections/${electionAutreGroupe._id}/vote`)
      .send({ candidateId: candG2._id.toString() });

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
