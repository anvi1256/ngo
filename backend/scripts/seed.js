require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const NGO = require('../models/NGO');
const Donation = require('../models/Donation');
const Post = require('../models/Post');
const { calculateTrustScore } = require('../utils/trustScore');
const { detectFraud } = require('../utils/fraudDetection');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ngo_platform';

// =====================
// SEED DATA
// =====================
const ngoData = require('./parsed_ngos.json');

async function seedDatabase() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      NGO.deleteMany({}),
      Donation.deleteMany({}),
      Post.deleteMany({}),
    ]);
    console.log('🗑️  Cleared existing data');

    // Create users
    const adminUser = await User.create({
      name: 'Platform Admin',
      email: 'admin@ngoplatform.in',
      password: 'Admin@1234',
      role: 'admin',
    });

    const normalUser = await User.create({
      name: 'Rahul Sharma',
      email: 'user@example.com',
      password: 'User@1234',
      role: 'user',
    });

    const ngoUser = await User.create({
      name: 'NGO Manager',
      email: 'ngo@example.com',
      password: 'NGO@1234',
      role: 'ngo',
      ngoProfile: { organizationName: 'Sample NGO', category: 'Education' },
    });

    console.log('👤 Created users:');
    console.log('   Admin: admin@ngoplatform.in / Admin@1234');
    console.log('   User:  user@example.com / User@1234');
    console.log('   NGO:   ngo@example.com / NGO@1234');

    // Seed NGOs
    const insertedNGOs = [];
    for (const data of ngoData) {
      // Add fake userId to ratings
      if (data.ratings && data.ratings.length > 0) {
        data.ratings = data.ratings.map((r) => ({ ...r, userId: normalUser._id }));
      }

      const ngo = new NGO({ ...data, owner: ngoUser._id });

      // Calculate avgRating
      if (ngo.ratings.length > 0) {
        const sum = ngo.ratings.reduce((acc, r) => acc + r.rating, 0);
        ngo.avgRating = Math.round((sum / ngo.ratings.length) * 10) / 10;
        ngo.ratingCount = ngo.ratings.length;
      }

      // Calculate trust & fraud scores
      const { trustScore, profileCompleteness } = calculateTrustScore(ngo);
      const { fraudScore, isFlagged, flagReason, fraudIndicators } = detectFraud(ngo);

      ngo.trustScore = trustScore;
      ngo.profileCompleteness = profileCompleteness;
      ngo.fraudScore = fraudScore;
      ngo.isFlagged = isFlagged;
      ngo.fraudIndicators = fraudIndicators;
      if (isFlagged) { ngo.flagReason = flagReason; ngo.flaggedAt = new Date(); }

      // Initialize donations
      ngo.donations = {
        totalDonations: 0,
        totalAmount: 0,
        donorCount: 0,
      };

      await ngo.save();
      insertedNGOs.push(ngo);
    }

    // Link first NGO to the ngoUser so dashboard works
    if (insertedNGOs.length > 0) {
      await User.findByIdAndUpdate(ngoUser._id, {
        'ngoProfile.ngoId': insertedNGOs[0]._id,
        'ngoProfile.organizationName': insertedNGOs[0].name,
      });
      // Also assign first NGO's owner to ngoUser
      await NGO.findByIdAndUpdate(insertedNGOs[0]._id, { owner: ngoUser._id });
      console.log(`🔗 Linked NGO "${insertedNGOs[0].name}" to ngo@example.com`);
    }

    console.log(`\n🏛️  Seeded ${insertedNGOs.length} NGOs`);

    // Add sample donations to verified NGOs
    const verifiedNGOs = insertedNGOs.filter((n) => n.verificationStatus === 'verified');
    const donationAmounts = [500, 1000, 2000, 5000, 10000, 500, 2500, 1500];

    for (const ngo of verifiedNGOs.slice(0, 8)) {
      const amount = donationAmounts[Math.floor(Math.random() * donationAmounts.length)];
      await Donation.create({
        donor: normalUser._id,
        ngo: ngo._id,
        amount,
        message: 'Proud to support this cause!',
        status: 'completed',
        taxBenefitEligible: !!ngo.pan,
      });
      await NGO.findByIdAndUpdate(ngo._id, {
        $inc: { 'donations.totalDonations': 1, 'donations.totalAmount': amount, 'donations.donorCount': 1 },
        $set: { 'donations.lastDonationAt': new Date() },
      });
    }

    console.log('💰 Added sample donations');

    // Show summary
    console.log('\n📊 Seed Summary:');
    console.log(`   Verified  : ${insertedNGOs.filter(n => n.verificationStatus === 'verified').length}`);
    console.log(`   Pending   : ${insertedNGOs.filter(n => n.verificationStatus === 'pending').length}`);
    console.log(`   Rejected  : ${insertedNGOs.filter(n => n.verificationStatus === 'rejected').length}`);
    console.log(`   Flagged   : ${insertedNGOs.filter(n => n.isFlagged).length}`);

    // Seed sample social feed posts
    const samplePosts = [
      { ngoId: null, content: '🍱 Today we served meals to 5,000 families in Chennai. Every meal is a step closer to ending hunger. Thank you donors! #FoodForAll', postType: 'update' },
      { ngoId: null, content: '📚 100 girls graduated from our literacy program today. Their smiles say it all. Education is the most powerful weapon. #GirlsEducation', postType: 'milestone' },
      { ngoId: null, content: '🌿 We planted 10,000 trees this monsoon season across 3 states. Join our next plantation drive this weekend!', postType: 'event' },
      { ngoId: null, content: '🙏 URGENT: Flood victims in Assam need immediate help. We are collecting blankets, dry food, and medicine. Please donate now!', postType: 'appeal' },
      { ngoId: null, content: '🐾 50 stray dogs were rescued this week from the highway. All vaccinated and up for adoption. DM us to adopt!', postType: 'update' },
      { ngoId: null, content: '📊 Annual Impact Report 2024 is live! We helped 2.1 million children with nutritious meals. Read the full report on our website.', postType: 'report' },
      { ngoId: null, content: '👩 Our women vocational training center in Delhi just graduated its 500th batch. These women are now entrepreneurs! 🎉', postType: 'milestone' },
      { ngoId: null, content: '🏥 Free health camp at Dharavi this Saturday. Check blood pressure, sugar, and eye tests — all free for residents.', postType: 'event' },
    ];

    const postAssignments = [
      [0, 5], // Akshaya Patra = index 4 NGO
      [4, 2], // Teach For India = index 0
      [6, 3], // Nanhi Kali = index 18
      [2, 1], // WWF = index 6
    ];

    let postCount = 0;
    for (let i = 0; i < samplePosts.length; i++) {
      const ngo = verifiedNGOs[i % verifiedNGOs.length];
      await Post.create({
        ngoId: ngo._id,
        postedBy: ngoUser._id,
        content: samplePosts[i].content,
        postType: samplePosts[i].postType,
        isPublished: true,
      });
      await NGO.findByIdAndUpdate(ngo._id, { $inc: { postCount: 1 } });
      postCount++;
    }
    console.log(`📝 Seeded ${postCount} social feed posts`);

    console.log('\n✅ Database seeded successfully!\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
}

seedDatabase();
