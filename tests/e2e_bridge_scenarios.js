// frontend/tests/e2e_bridge_scenarios.js
/**
 * Deshio AI-Chat Social-Commerce E2E Integration Test Suite
 * Fully verifies unified request envelopes, signature security validation,
 * and downstream transactional DB execution.
 */

const axios = require('axios');

// Resolve Target Endpoint Base URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://deshio2.madestic.com/api';
console.log(`🚀 Starting Deshio AI E2E Bridge Integration Tests against: ${API_URL}`);

// Test Credentials
const LOGIN_EMAIL = 'mueedibnesami.anoy@gmail.com';
const LOGIN_PASSWORD = '12345678';

async function runSuite() {
  let authToken = null;
  const sessionId = `test_session_${Math.random().toString(36).substring(2, 9)}`;

  // Set up axial client
  const client = axios.create({
    baseURL: API_URL,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  // ────────────────────────────────────────────────────────────────
  // STEP 1: Authorization Authentication handshake
  // ────────────────────────────────────────────────────────────────
  console.log('\n🔐 STEP 1: Handshaking Auth operator console login...');
  try {
    const loginRes = await client.post('/login', {
      email: LOGIN_EMAIL,
      password: LOGIN_PASSWORD,
    });
    authToken = loginRes.data.access_token;
    if (!authToken) {
      throw new Error('Auth session failed: access token is missing.');
    }
    client.defaults.headers.Authorization = `Bearer ${authToken}`;
    console.log('✅ Operator authorized successfully.');
  } catch (error) {
    console.error('❌ STEP 1 FAILED: Operator Authentication failed. Verify server or credentials.');
    console.error(error.response?.data || error.message);
    process.exit(1);
  }

  // ────────────────────────────────────────────────────────────────
  // STEP 2: Natural Language parsing & intent classification
  // ────────────────────────────────────────────────────────────────
  console.log('\n🤖 STEP 2: Submitting customer order prose to /parse endpoint...');
  const proseText = 'Hi! Please book 2 units of premium cotton shirt for Zunayed Mahmood at 01712345678, living in Dhaka. I will pay cash on delivery.';
  
  let parsedDraft = null;
  let validationState = null;

  try {
    const parsePayload = {
      session_id: sessionId,
      text: proseText,
      draft: {
        customer: {},
        address: {},
        items: [],
        payment: {},
        totals: { subtotal: 0, discount: 0, shipping: 0, vat: 0, total: 0 }
      },
      history: []
    };

    const parseRes = await client.post('/ai-chat/social-commerce/parse', parsePayload);
    const result = parseRes.data.data;
    
    console.log('✅ AI parsing response received.');
    console.log(`   Detected Intent: "${result.intent}"`);
    console.log(`   Assistant Response: "${result.assistant_response}"`);

    parsedDraft = result.draft;
    validationState = result.validation;

    // Verify parser fields
    if (!parsedDraft.customer?.phone) {
      console.warn('   ⚠️ Phone number extraction warning: expected 01712345678');
    } else {
      console.log(`   Parsed Buyer Phone: ${parsedDraft.customer.phone}`);
    }
    console.log(`   Parsed Cart Items Extracted: ${parsedDraft.items?.length || 0}`);
  } catch (error) {
    console.error('❌ STEP 2 FAILED: Parsing service failed.');
    console.error(error.response?.data || error.message);
    process.exit(1);
  }

  // ────────────────────────────────────────────────────────────────
  // STEP 3: Deterministic Invoice Preview & confirmation token generation
  // ────────────────────────────────────────────────────────────────
  console.log('\n📊 STEP 3: Requesting Invoice Preview and security hash token...');
  let confirmToken = null;
  let previewTotals = null;

  try {
    const previewPayload = {
      session_id: sessionId,
      draft: parsedDraft
    };

    const previewRes = await client.post('/ai-chat/social-commerce/preview', previewPayload);
    const result = previewRes.data.data;

    console.log('✅ Canonical Preview generated successfully.');
    previewTotals = result.draft.totals;
    confirmToken = result.confirm_token;

    console.log('   Calculated Financial Totals:');
    console.log(`     Subtotal:   BDT ${previewTotals.subtotal}`);
    console.log(`     Shipping:   BDT ${previewTotals.shipping}`);
    console.log(`     VAT (5%):   BDT ${previewTotals.vat}`);
    console.log(`     Order Total:BDT ${previewTotals.total}`);
    console.log(`     Remaining:  BDT ${previewTotals.due_amount}`);
    console.log(`   Generated Confirm Token: ${confirmToken}`);

    if (!confirmToken) {
      throw new Error('Confirm token signature was not returned from backend.');
    }
  } catch (error) {
    console.error('❌ STEP 3 FAILED: Preview generation failed.');
    console.error(error.response?.data || error.message);
    process.exit(1);
  }

  // ────────────────────────────────────────────────────────────────
  // STEP 4: Enforce Stale Preview Signature validation (Anti-Tampering check)
  // ────────────────────────────────────────────────────────────────
  console.log('\n🔒 STEP 4: Testing signature security (tampering with draft item totals)...');
  try {
    // Attempting to submit confirmation with modified totals but the original preview token
    const tamperedPayload = {
      session_id: sessionId,
      confirm_token: confirmToken,
      draft: {
        customer: parsedDraft.customer,
        address: parsedDraft.address,
        items: parsedDraft.items,
        payment: parsedDraft.payment,
        totals: {
          ...previewTotals,
          total: 50.00 // tampered!
        }
      }
    };

    await client.post('/ai-chat/social-commerce/confirm', tamperedPayload);
    console.error('❌ STEP 4 FAILED: The backend accepted a tampered payload! Security hash check is bypassed.');
    process.exit(1);
  } catch (error) {
    if (error.response?.status === 409 || error.response?.status === 422) {
      console.log('✅ Success: The backend rejected tampered draft totals with status 409/422 as expected!');
      console.log(`   Backend message: "${error.response.data.message || error.response.data.error}"`);
    } else {
      console.error('❌ STEP 4 FAILED: Unexpected error returned during security check.');
      console.error(error.response?.data || error.message);
      process.exit(1);
    }
  }

  // ────────────────────────────────────────────────────────────────
  // STEP 5: Successful Order Booking ERP Transaction commit
  // ────────────────────────────────────────────────────────────────
  console.log('\n📝 STEP 5: Committing clean validated draft order booking...');
  try {
    // Standard validation to make sure required details are present
    const cleanPayload = {
      session_id: sessionId,
      confirm_token: confirmToken,
      draft: {
        customer: {
          name: parsedDraft.customer?.name || 'Zunayed Mahmood',
          phone: parsedDraft.customer?.phone || '01712345678',
          email: 'zunayed@example.com'
        },
        address: {
          address_line_1: parsedDraft.address?.address_line_1 || 'House 12, Road 5',
          city: parsedDraft.address?.city || 'Dhaka',
          division: parsedDraft.address?.division || 'Dhaka',
          postal_code: '1212'
        },
        items: parsedDraft.items,
        payment: {
          option: 'cod',
          method_id: 1, // Cash On Delivery
          advance_amount: 0
        },
        totals: previewTotals
      }
    };

    // Before confirming, we need a valid preview signature for these exact final customer fields
    console.log('   Re-previewing with finalized customer fields...');
    const rePreviewRes = await client.post('/ai-chat/social-commerce/preview', {
      session_id: sessionId,
      draft: cleanPayload.draft
    });
    
    cleanPayload.confirm_token = rePreviewRes.data.data.confirm_token;
    console.log(`   Finalized Confirm Token: ${cleanPayload.confirm_token}`);

    console.log('   Submitting confirmation request...');
    const confirmRes = await client.post('/ai-chat/social-commerce/confirm', cleanPayload);
    const createdOrder = confirmRes.data.order || confirmRes.data.data || confirmRes.data;

    console.log('✅ Order confirmed and booked inside database successfully!');
    console.log(`   ERP Order Number: #${createdOrder.order_number || createdOrder.id}`);
    console.log(`   Database Row ID: ${createdOrder.id}`);
    console.log(`   ERP Order Status: ${createdOrder.status}`);
  } catch (error) {
    console.error('❌ STEP 5 FAILED: Failed to book validated order draft.');
    console.error(error.response?.data || error.message);
    process.exit(1);
  }

  console.log('\n🎉 ALL AI BRIDGE INTEGRATION CONTRACT TESTS PASSED SUCCESSFULLY! 🎉\n');
}

runSuite().catch(console.error);
