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

---

## 3. Moyenne pédagogique sur 5 par critère (Évaluations des professeurs)

**Collection cible dans Compass :** `evaluationresponses`

Calcule la note moyenne sur 5 pour chaque critère d'évaluation d'un module/professeur. (Supprimez l'étape `$match` pour agréger toutes les évaluations.)

```json
[
  {
    "$unwind": "$notes"
  },
  {
    "$group": {
      "_id": {
        "evaluationId": "$evaluationId",
        "critere": "$notes.critere"
      },
      "moyenneSur5": { "$avg": "$notes.note" },
      "nombreReponses": { "$sum": 1 }
    }
  },
  {
    "$lookup": {
      "from": "evaluations",
      "localField": "_id.evaluationId",
      "foreignField": "_id",
      "as": "evaluation"
    }
  },
  {
    "$unwind": "$evaluation"
  },
  {
    "$project": {
      "_id": 0,
      "professeur": "$evaluation.professeur",
      "matiere": "$evaluation.matiere",
      "critere": "$_id.critere",
      "moyenneSur5": { "$round": ["$moyenneSur5", 2] },
      "nombreReponses": 1
    }
  },
  {
    "$sort": { "professeur": 1, "critere": 1 }
  }
]
```

---

## 4. Répartition des étudiants par Campus et par Filière

**Collection cible dans Compass :** `users`

Extrait le code campus (`R`, `C`, `M`, `T`) depuis le préfixe du `matricule` et regroupe les étudiants par campus et filière.

```json
[
  {
    "$match": { "role": "student" }
  },
  {
    "$project": {
      "campus": { "$arrayElemAt": [{ "$split": ["$matricule", "-"] }, 0] },
      "filiere": 1
    }
  },
  {
    "$group": {
      "_id": {
        "campus": "$campus",
        "filiere": "$filiere"
      },
      "totalEtudiants": { "$sum": 1 }
    }
  },
  {
    "$sort": { "_id.campus": 1, "totalEtudiants": -1 }
  }
]
```
