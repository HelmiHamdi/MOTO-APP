import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';

const [phone = '', password = '', name] = process.argv.slice(2);

if (!/^[2-9]\d{7}$/.test(phone) || password.length < 8) {
  console.log('Usage : npm run admin -- <téléphone 8 chiffres> <mot de passe 8+> [nom]');
  process.exit(1);
}

try {
  await connectDB();

  const existing = await User.findOne({ phone });

  if (existing && existing.role !== 'admin') {
    // Sécurité : on ne touche pas au compte d'un client ou d'un chauffeur
    console.log('Ce numéro appartient à un compte non administrateur.');
    process.exitCode = 1;
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    if (existing) {
      await User.updateOne({ _id: existing._id }, { passwordHash, ...(name && { name }) });
      console.log('Mot de passe administrateur modifié');
    } else {
      await User.create({ role: 'admin', name: name ?? 'Administrateur', phone, passwordHash });
      console.log('Administrateur créé');
    }
  }
} catch (err) {
  console.error('Erreur :', err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}