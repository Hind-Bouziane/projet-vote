# Pipelines d'Agrégation MongoDB (MongoDB Compass)

Ces pipelines sont prêts à être copiés/collés dans l'onglet **Aggregations** de **MongoDB Compass** (mode *Text* / JSON).

---

## 1. Décompte des votes par candidat (pour un scrutin donné)

**Collection cible dans Compass :** `votes`

Remplacez l'ObjectId dans `$match` par l'`_id` réel du scrutin souhaité (ou supprimez l'étape `$match` pour voir tous les scrutins).

```json
[
  {
    "$match": {
      "electionId": { "$oid": "674100000000000000000001" }
    }
  },
  {
    "$group": {
      "_id": "$candidateId",
      "totalVotes": { "$sum": 1 }
    }
  },
  {
    "$lookup": {
      "from": "candidates",
      "localField": "_id",
      "foreignField": "_id",
      "as": "candidat"
    }
  },
  {
    "$unwind": {
      "path": "$candidat",
      "preserveNullAndEmptyArrays": true
    }
  },
  {
    "$project": {
      "_id": 0,
      "candidateId": "$_id",
      "nomCandidat": "$candidat.nom",
      "totalVotes": 1
    }
  },
  {
    "$sort": { "totalVotes": -1 }
  }
]
```

---

## 2. Taux de participation par scrutin

**Collection cible dans Compass :** `elections`

Ce pipeline croise la collection `elections` avec la feuille d'émargement `voters` et le nombre total d'étudiants (`users` avec `role: "student"`) pour calculer le nombre de votants et le taux de participation.

```json
[
  {
    "$lookup": {
      "from": "voters",
      "localField": "_id",
      "foreignField": "electionId",
      "as": "votants"
    }
  },
  {
    "$lookup": {
      "from": "users",
      "pipeline": [
        { "$match": { "role": "student" } },
        { "$count": "totalEtudiants" }
      ],
      "as": "statsEtudiants"
    }
  },
  {
    "$addFields": {
      "nombreVotants": { "$size": "$votants" },
      "totalEtudiants": {
        "$ifNull": [
          { "$arrayElemAt": ["$statsEtudiants.totalEtudiants", 0] },
          0
        ]
      }
    }
  },
  {
    "$project": {
      "_id": 1,
      "titre": 1,
      "statut": 1,
      "nombreVotants": 1,
      "totalEtudiants": 1,
      "tauxParticipationPourcent": {
        "$cond": [
          { "$gt": ["$totalEtudiants", 0] },
          {
            "$round": [
              {
                "$multiply": [
                  { "$divide": ["$nombreVotants", "$totalEtudiants"] },
                  100
                ]
              },
              2
            ]
          },
          0
        ]
      }
    }
  }
]
```
