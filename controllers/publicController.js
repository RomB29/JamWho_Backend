const Profile = require('../models/Profile');
const { serializeGuestProfile } = require('../utils/responseSerializers');

// Nombre de profils renvoyés à un visiteur non connecté (échantillon aléatoire)
const GUEST_PROFILES_SAMPLE_SIZE = 30;

/**
 * Mode spectateur : profils visibles sans compte.
 * Uniquement des utilisateurs ayant validé l'onboarding, avec un sous-ensemble
 * de champs (pas de localisation précise, pas d'identifiant utilisateur).
 */
exports.getGuestProfiles = async (req, res) => {
  try {
    const profiles = await Profile.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: false } },
      { $match: { 'user.onboardingValidated': true } },
      { $sample: { size: GUEST_PROFILES_SAMPLE_SIZE } },
      {
        $project: {
          pseudo: 1,
          age: 1,
          sexe: 1,
          photos: 1,
          description: 1,
          instruments: 1,
          styles: 1,
          media: 1,
          locationName: 1
        }
      }
    ]);

    res.json(profiles.map((p) => serializeGuestProfile(p)));
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
