const fs = require('fs');

const rawData = fs.readFileSync('raw_ngos.txt', 'utf8').trim().split('\n');
const headers = rawData[0].split(',');
const lines = rawData.slice(1);

const ngos = lines.map(line => {
  // Regex to match markdown links
  line = line.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  const values = line.split(',');
  
  return {
    name: values[0],
    description: values[1],
    category: values[2],
    address: {
      street: values[3],
      city: values[4],
      state: values[5],
      pincode: values[6]
    },
    location: {
      type: 'Point',
      coordinates: [parseFloat(values[8]), parseFloat(values[7])] // [lng, lat]
    },
    contactEmail: values[9],
    phone: values[10],
    website: `https://${values[11]}`,
    verificationStatus: values[12] === 'true' ? 'verified' : 'pending',
    isFlagged: values[13] === 'true',
    trustScore: parseInt(values[14]),
    documentsCount: parseInt(values[15]),
    profileCompleteness: parseInt(values[16]),
    lastActivity: new Date(values[17]),
    avgRating: parseFloat(values[18]),
    ratingCount: parseInt(values[19]),
    foundedYear: parseInt(values[20]),
    teamSize: parseInt(values[21]),
    beneficiariesServed: parseInt(values[22]),
    ratings: [],
    documents: [],
    pan: `AAAC${Math.random().toString(36).substring(2, 6).toUpperCase()}X`
  };
});

fs.writeFileSync('parsed_ngos.json', JSON.stringify(ngos, null, 2));
console.log('Parsed successfully to parsed_ngos.json');
