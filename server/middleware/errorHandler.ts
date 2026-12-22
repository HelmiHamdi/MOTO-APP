import type { ErrorRequestHandler } from 'express';

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err.code === 11000) {
    const error = err.keyPattern?.phone ? 'Ce numéro est déjà inscrit'
      : err.keyPattern?.email ? 'Cette adresse e-mail est déjà utilisée'
      : 'Vous avez déjà une course en cours';
    return void res.status(409).json({ error });
  }
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Erreur serveur' });
};