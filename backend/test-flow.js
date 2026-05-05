const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5000/api/v1';
const DUMMY_IMAGE = path.join(__dirname, 'dummy.png');

// Create dummy file for upload test (doesn't have to be a real PNG for multer mime type check if we append with content-type)
fs.writeFileSync(DUMMY_IMAGE, 'fake png data');

async function testIntegrationFlow() {
  try {
    console.log('1. Registering new NGO...');
    const emailStr = `test_ngo_${Date.now()}@example.com`;
    const regRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Integration Test NGO',
      email: emailStr,
      password: 'Password123',
      role: 'ngo',
      organizationName: 'Testing Automated NGO',
      category: 'Education'
    });
    
    const ngoUser = regRes.data.data.user;
    const ngoToken = regRes.data.data.token;
    const ngoId = ngoUser.ngoProfile.ngoId;
    console.log(`✅ Registered NGO User: ${ngoUser.id}, NGO Profile ID: ${ngoId}`);

    console.log('\n2. Uploading Gallery Image...');
    const form = new FormData();
    form.append('images', fs.createReadStream(DUMMY_IMAGE), {
      filename: 'dummy.png',
      contentType: 'image/png',
    });
    form.append('caption', 'My Test Integration Image');
    
    const uploadRes = await axios.post(`${BASE_URL}/ngos/${ngoId}/gallery`, form, {
      headers: {
        ...form.getHeaders(),
        Authorization: `Bearer ${ngoToken}`
      }
    });
    console.log(`✅ Upload successful. Gallery size: ${uploadRes.data.data.length}`);
    const imageId = uploadRes.data.data[0]._id;

    console.log('\n3. Logging in as Admin...');
    // Setup admin seed locally if exists, or register if needed. 
    // Usually admin@ngoplatform.in / Admin@1234
    let adminToken;
    try {
      const adminLogin = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@ngoplatform.in',
        password: 'Admin@1234'
      });
      adminToken = adminLogin.data.data.token;
      console.log('✅ Logged in as Admin');
    } catch(err) {
      console.log('Admin login failed, creating an admin account...');
      const adminReg = await axios.post(`${BASE_URL}/auth/register`, {
          name: 'Super Admin',
          email: `admin_${Date.now()}@ngoplatform.in`,
          password: 'Admin@1234',
          role: 'admin'
      });
      adminToken = adminReg.data.data.token;
      console.log('✅ Created temporary Admin account');
    }

    console.log('\n4. Fetching Pending Gallery Images as Admin...');
    const pendingRes = await axios.get(`${BASE_URL}/admin/gallery/pending`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const pendingItems = pendingRes.data.data;
    console.log(`✅ Found ${pendingItems.length} pending images in total`);
    
    // Check if ours is in there
    const foundPending = pendingItems.find(img => img.imageId === imageId);
    if(foundPending) {
       console.log(`✅ Verified our target image is in the pending list.`);
    } else {
       throw new Error("Could not find the uploaded image in pending list!");
    }

    console.log('\n5. Admin Approves the Image...');
    const verifyRes = await axios.patch(`${BASE_URL}/admin/ngos/${ngoId}/gallery/${imageId}/verify`, {
        status: 'verified',
        adminNote: 'Looks great!'
    }, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log(`✅ Image verified. Status is now: ${verifyRes.data.data.status}`);

    console.log('\n6. Checking Public NGO Endpoint (User flow)...');
    const pubRes = await axios.get(`${BASE_URL}/ngos/${ngoId}`);
    const publicGallery = pubRes.data.data.gallery;
    console.log(`✅ Public Gallery Size: ${publicGallery.length}`);
    if (publicGallery.length > 0 && publicGallery[0]._id === imageId) {
      console.log(`🎉 SUCCESS: Verified Image is correctly exposed to the public!`);
    } else {
      console.log(`❌ FAIL: Image was not exposed to public after verification.`);
    }

    // Cleanup
    fs.unlinkSync(DUMMY_IMAGE);
    console.log('\nIntegration Test Flow Completed Successfully.');
  } catch (err) {
    console.error('Test Flow Error:', err.response ? err.response.data : err.message);
    if(fs.existsSync(DUMMY_IMAGE)) fs.unlinkSync(DUMMY_IMAGE);
  }
}

testIntegrationFlow();
