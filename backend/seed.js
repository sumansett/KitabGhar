// Run with:  npm run seed   (inside /backend)
// WARNING: this wipes users, books, orders, reviews, progress and notifications.
import { env } from './config/env.js';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Book from './models/Book.js';
import Order from './models/Order.js';
import Review from './models/Review.js';
import Progress from './models/Progress.js';
import Notification from './models/Notification.js';
import AuditLog from './models/AuditLog.js';
import Payout from './models/Payout.js';

const paragraphs = [
  'The morning arrived slowly, the way it does in towns where nobody is in a hurry. Light slid across the rooftops and settled on the window sill, warming the edge of an open notebook.',
  'There is a particular kind of quiet that belongs to old libraries. It is not silence exactly, but the soft sound of pages remembering the hands that turned them.',
  '"Start with the smallest true thing," she said. "Everything larger will arrange itself around it." He wrote that down, though he did not yet understand it.',
  'By evening the rain had stopped. The streets shone, and the whole city smelled of wet stone and chai. Somewhere a radio played an old song, thin and sweet.',
  'He had always believed that a person was made of the stories they kept. Tonight, for the first time, he wondered how many of his own he had never told.',
  'Maps, she once explained, are only promises. The land underneath is free to disagree, and usually does, which is exactly why we go there.',
];

const makeChapters = (titles) =>
  titles.map((title, i) => ({
    title,
    text: [0, 1, 2, 3, 4].map((k) => paragraphs[(i + k) % paragraphs.length]).join('\n\n'),
  }));

const catalogue = [
  ['The Lantern Keeper\'s Daughter', 'Meera Iyer', 'Fiction', 249, 'A lighthouse, a missing ledger and a girl who can read the sea. A slow, warm mystery set on the Konkan coast.', ['mystery', 'coast', 'family'], '/covers/lantern-keepers-daughter.jpg'],
  ['Monsoon Letters', 'Arjun Nair', 'Fiction', 199, 'Twelve letters written across one rainy season that quietly rearrange two families.', ['letters', 'family'], '/covers/monsoon-letters.jpg'],
  ['A Short Atlas of Quiet Places', 'Ritu Sharma', 'Travel', 299, 'Small towns, slow trains and the art of arriving without a plan.', ['travel', 'essays'], '/covers/short-atlas-quiet-places.jpg'],
  ['Spice Routes at Home', 'Farah Khan', 'Cooking', 349, 'Forty weeknight recipes built on a dozen spices and a very small pantry.', ['recipes', 'indian'], '/covers/spice-routes-at-home.jpg'],
  ['The Calm Mind Workbook', 'Dr. Anil Verma', 'Self-Help', 0, 'A free, practical workbook for building a steadier attention span.', ['mindfulness', 'free'], '/covers/calm-mind-workbook.svg'],
  ['Code Like a Craftsperson', 'Neha Kulkarni', 'Technology', 399, 'Habits, tools and small rituals for writing software you are proud of.', ['programming', 'career'], '/covers/code-like-craftsperson.svg'],
  ['Little Rivers of Time', 'Sameer Joshi', 'History', 279, 'The history of an ordinary river town, told through its ferry, bazaar and school.', ['history', 'india'], '/covers/little-rivers-of-time.jpg'],
  ['The Quiet Equation', 'Isha Menon', 'Science', 329, 'A friendly walk through the maths that quietly runs the modern world.', ['maths', 'popular science'], '/covers/quiet-equation.jpg'],
  ['Paper Kites over Jaipur', 'Meera Iyer', 'Children', 149, 'Two cousins, one rooftop and the greatest kite battle the old city has seen.', ['kids', 'illustrated'], '/covers/paper-kites-jaipur.jpg'],
  ['Founders on Foot', 'Karan Malhotra', 'Business', 359, 'How a dozen small-town founders built companies without a single investor meeting.', ['startups', 'india'], '/covers/founders-on-foot.jpg'],
  ['Verses for Slow Evenings', 'Tara Bose', 'Poetry', 129, 'A pocket collection of evening poems about tea, trains and returning home.', ['poetry'], '/covers/verses-slow-evenings.jpg'],
  ['The Last Printing Press', 'Arjun Nair', 'Fiction', 219, 'In a town that has stopped reading, one printer refuses to switch off his machine.', ['literary', 'town'], '/covers/last-printing-press.jpg'],
];

const run = async () => {
  await connectDB();
  await Promise.all([User, Book, Order, Review, Progress, Notification, AuditLog, Payout].map((m) => m.deleteMany({})));

  const admin = await User.create({ name: env.adminName, email: env.adminEmail, password: env.adminPassword, role: 'admin' });
  const authors = await User.create([
    { name: 'Meera Iyer', email: 'meera@kitabghar.com', password: 'Author@123', role: 'author', bio: 'Writes slow, warm stories.' },
    { name: 'Arjun Nair', email: 'arjun@kitabghar.com', password: 'Author@123', role: 'author', bio: 'Novelist and part-time printer.' },
  ]);
  const readers = await User.create([
    { name: 'Riya Patel', email: 'reader@kitabghar.com', password: 'Reader@123', role: 'customer' },
    { name: 'Dev Sharma', email: 'dev@kitabghar.com', password: 'Reader@123', role: 'customer' },
  ]);

  const books = [];
  for (const [i, [title, author, category, price, description, tags, coverUrl]] of catalogue.entries()) {
    const publisher = author === 'Arjun Nair' ? authors[1] : authors[0];
    books.push(
      await Book.create({
        title, author, category, price, description, tags, coverUrl,
        publisher: publisher._id,
        pages: 120 + i * 17,
        format: 'TEXT',
        status: 'approved',
        featured: i < 5,
        chapters: makeChapters(['The Beginning', 'A Door Left Open', 'What the Rain Knew', 'Small Hours', 'Homecoming']),
      })
    );
  }
  await Book.create({
    title: 'Draft: The Salt Road', author: 'Meera Iyer', category: 'History', price: 199,
    coverUrl: '/covers/draft-salt-road.svg',
    description: 'Awaiting admin review (demo of the approval flow).', publisher: authors[0]._id, status: 'pending',
    chapters: makeChapters(['Prologue']),
  });

  // demo purchases, reviews, progress
  for (const b of books.slice(0, 4)) {
    await Order.create({ user: readers[0]._id, book: b._id, amount: b.price, invoiceNo: `KG-SEED-${b._id.toString().slice(-4).toUpperCase()}` });
    await Book.findByIdAndUpdate(b._id, { $inc: { sales: 1 } });
  }
  for (const b of books.slice(2, 6)) {
    await Order.create({ user: readers[1]._id, book: b._id, amount: b.price, invoiceNo: `KG-SEED-D${b._id.toString().slice(-4).toUpperCase()}` });
    await Book.findByIdAndUpdate(b._id, { $inc: { sales: 1 } });
  }
  const reviews = [
    [books[0], readers[0], 5, 'Wrapped me up from the first page. Beautifully slow.'],
    [books[1], readers[0], 4, 'Gentle and moving. The fourth letter stayed with me.'],
    [books[2], readers[0], 5, 'Made me want to book a train ticket immediately.'],
    [books[2], readers[1], 4, 'Lovely essays, great for weekend reading.'],
    [books[3], readers[1], 5, 'The five-spice dal is now a weekly ritual.'],
    [books[4], readers[1], 4, 'Simple, practical and free. Hard to complain!'],
  ];
  for (const [book, user, rating, comment] of reviews) await Review.create({ book: book._id, user: user._id, rating, comment });
  for (const b of books) {
    const rs = await Review.find({ book: b._id });
    if (rs.length) {
      await Book.findByIdAndUpdate(b._id, {
        ratingAvg: Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10,
        ratingCount: rs.length,
      });
    }
  }
  await Progress.create({ user: readers[0]._id, book: books[0]._id, percent: 40, position: 2 });

  console.log('\nSeed complete. Demo logins:');
  console.log(`   Admin  (port 5174): ${env.adminEmail} / ${env.adminPassword}`);
  console.log('   Reader (port 5173): reader@kitabghar.com / Reader@123');
  console.log('   Author (port 5173): meera@kitabghar.com / Author@123\n');
  await mongoose.disconnect();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
