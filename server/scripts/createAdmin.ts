
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';

const [phone = '', password = '', name = 'Administrateur'] = process.argv.slice(2);

if (!/^[2-9]\d{7}$/.test(phone) || password.length < 8) {
  console.log('Usage : npm run admin -- <téléphone 8 chiffres> <mot de passe 8+> [nom]');
  process.exit(1);
}

try {
  await connectDB();

  if (await User.exists({ phone })) {
    console.log('Ce numéro existe déjà.');
  } else {
    await User.create({
      role: 'admin',
      name,
      phone,
      passwordHash: await bcrypt.hash(password, 10),
    });
    console.log('Administrateur créé');
  }
} catch (err) {
  console.error('Erreur :', err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}