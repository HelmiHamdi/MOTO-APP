import type { ErrorRequestHandler } from 'express';

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err.code === 11000) {
    return void res.status(409).json({ error: err.keyPattern?.phone ? 'Ce numéro est déjà inscrit' : 'Vous avez déjà une course en cours' });
  }
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Erreur serveur' });
};
