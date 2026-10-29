import { generateResponse } from './src/responder.js';

async function runTests() {
  console.log('🧪 Starting Virtual WhatsApp Assistant Test Suite...\n');

  const scenarios = [
    {
      name: 'Scenario 1: Tracking by Order ID',
      input: { senderPhone: '919876543210', messageText: 'Can you check status of PRC-M5WE3ULL please?', hasMedia: false }
    },
    {
      name: 'Scenario 2: Tracking by Customer Phone (Auto-detected)',
      input: { senderPhone: '917478517474', messageText: 'Where is my order? Has it been shipped?', hasMedia: false }
    },
    {
      name: 'Scenario 3: Customer Photo / Video / UGC Review',
      input: { senderPhone: '919999999999', messageText: 'Look how fast it drifts on tiles! Love it', hasMedia: true }
    },
    {
      name: 'Scenario 4: Casual Closing / "Ok" / "Thanks" (Avoid ping-pong loop)',
      input: { senderPhone: '919999999999', messageText: 'ok thanks 👍', hasMedia: false }
    },
    {
      name: 'Scenario 5: Promotional Spam / Scam Links',
      input: { senderPhone: '919999999999', messageText: 'Congratulations you won 50,000 cash! Click this link to claim now http://scam.example.com', hasMedia: false }
    },
    {
      name: 'Scenario 6: Angry Complaint / Refund Demand (Escalation)',
      input: { senderPhone: '917780764051', messageText: 'My order PRC-3RSJCZTY was cancelled. I want my refund immediately!', hasMedia: false }
    },
    {
      name: 'Scenario 7: Product / Technical Inquiry',
      input: { senderPhone: '918888888888', messageText: 'Do these mini cars come with extra tires and cones? How long does battery last?', hasMedia: false }
    }
  ];

  for (const s of scenarios) {
    console.log(`----------------------------------------------------------------`);
    console.log(`▶️ ${s.name}`);
    console.log(`Input Text: "${s.input.messageText}" | Media: ${s.input.hasMedia} | Phone: ${s.input.senderPhone}`);
    try {
      const res = await generateResponse(s.input);
      console.log(`Action: ${res.action.toUpperCase()}`);
      if (res.emoji) console.log(`Reaction: ${res.emoji}`);
      if (res.text) console.log(`Response:\n${res.text}`);
      console.log(`Reason: ${res.logReason}`);
    } catch (e) {
      console.error(`Error in ${s.name}:`, e);
    }
  }

  console.log(`\n----------------------------------------------------------------`);
  console.log('✅ Test Suite Completed!');
  process.exit(0);
}

runTests();
