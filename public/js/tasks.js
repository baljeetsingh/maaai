/*
 * Everything MAAai says, in English, Hinglish and Hindi, plus the step lists for each task.
 * Button names stay in English quotes, exactly as they appear on screen.
 */
(function (root) {
  'use strict';

  const PHRASES = {
    greet: {
      en: 'Yes, tell me. What do you want to do?',
      hinglish: 'Haan, boliye. Aap kya karna chahte hain?',
      hi: 'हाँ, बोलिए। आप क्या करना चाहते हैं?'
    },
    greet_short: { en: 'Yes, tell me.', hinglish: 'Haan, boliye.', hi: 'हाँ, बोलिए।' },
    listening: { en: 'Listening...', hinglish: 'Sun rahi hoon...', hi: 'सुन रही हूँ...' },
    confirm_pension: {
      en: 'You want to fill the pension form. Right?',
      hinglish: 'Aapko pension ka form bharna hai. Sahi hai?',
      hi: 'आपको पेंशन का फॉर्म भरना है। सही है?'
    },
    confirm_ride: {
      en: 'You want to book a ride{to}. Right?',
      hinglish: 'Aapko{to} ride book karni hai. Sahi hai?',
      hi: 'आपको{to} गाड़ी बुक करनी है। सही है?'
    },
    confirm_chat: {
      en: 'You want to send a message to {name}. Right?',
      hinglish: 'Aapko {name} ko message bhejna hai. Sahi hai?',
      hi: 'आपको {name} को मैसेज भेजना है। सही है?'
    },
    done_chat: {
      en: 'Done! Your message is sent. {name} has seen it.',
      hinglish: 'Ho gaya! Aapka message chala gaya. {name} ne dekh bhi liya.',
      hi: 'हो गया! आपका मैसेज चला गया। {name} ने देख भी लिया।'
    },
    ask_msg: {
      en: 'What should I write? Say your message.',
      hinglish: 'Kya likhna hai? Apna message boliye.',
      hi: 'क्या लिखना है? अपना मैसेज बोलिए।'
    },
    field_fail_msg: {
      en: 'I did not catch the message. Please say it again.',
      hinglish: 'Message samajh nahin aaya. Ek baar phir boliye.',
      hi: 'मैसेज समझ नहीं आया। एक बार फिर बोलिए।'
    },
    send_confirm: {
      en: "I wrote: '{v}'. Shall I send it to {name}?",
      hinglish: "Maine likha: '{v}'. {name} ko bhej doon?",
      hi: "मैंने लिखा: '{v}'। {name} को भेज दूँ?"
    },
    confirm_font: {
      en: 'You want to make the letters bigger. Right?',
      hinglish: 'Aapko akshar bade karne hain. Sahi hai?',
      hi: 'आपको अक्षर बड़े करने हैं। सही है?'
    },
    ok_looking: {
      en: 'Okay. Let me look at your screen.',
      hinglish: 'Theek hai. Main screen dekh rahi hoon.',
      hi: 'ठीक है। मैं स्क्रीन देख रही हूँ।'
    },
    step_prefix: { en: 'Step {n} of {total}.', hinglish: 'Step {n} of {total}.', hi: 'स्टेप {n}, कुल {total}।' },
    good: { en: 'Very good.', hinglish: 'Bahut accha.', hi: 'बहुत अच्छा।' },
    done_pension: {
      en: 'Done! Your pension form is sent.',
      hinglish: 'Ho gaya! Aapka pension form chala gaya.',
      hi: 'हो गया! आपका पेंशन फॉर्म भेज दिया गया।'
    },
    done_ride: {
      en: 'Done! Your ride is booked. The driver is on the way.',
      hinglish: 'Ho gaya! Aapki ride book ho gayi. Driver aa raha hai.',
      hi: 'हो गया! आपकी गाड़ी बुक हो गई। ड्राइवर आ रहा है।'
    },
    done_font: {
      en: 'Done! The letters are bigger now.',
      hinglish: 'Ho gaya! Ab akshar bade ho gaye.',
      hi: 'हो गया! अब अक्षर बड़े हो गए।'
    },
    ask_name: { en: 'Tell me your full name.', hinglish: 'Apna poora naam boliye.', hi: 'अपना पूरा नाम बोलिए।' },
    ask_dob: {
      en: 'Tell me your date of birth. For example: 10 March 1960.',
      hinglish: 'Apni janam tithi boliye. Jaise: das March unnees sau saath.',
      hi: 'अपनी जन्म तिथि बोलिए। जैसे: दस मार्च उन्नीस सौ साठ।'
    },
    ask_phone: {
      en: 'Tell me your 10 digit mobile number.',
      hinglish: 'Apna das ank ka mobile number boliye.',
      hi: 'अपना दस अंकों का मोबाइल नंबर बोलिए।'
    },
    ask_place: { en: 'Where do you want to go?', hinglish: 'Aapko kahan jaana hai?', hi: 'आपको कहाँ जाना है?' },
    readback_name: { en: 'Name: {v}. Is that right?', hinglish: 'Naam: {v}. Sahi hai?', hi: 'नाम: {v}। सही है?' },
    readback_dob: {
      en: 'Date of birth: {v}. Is that right?',
      hinglish: 'Janam tithi: {v}. Sahi hai?',
      hi: 'जन्म तिथि: {v}। सही है?'
    },
    readback_phone: { en: 'Number: {v}. Is that right?', hinglish: 'Number: {v}. Sahi hai?', hi: 'नंबर: {v}। सही है?' },
    typed_for_you: {
      en: "I typed '{v}' in the box for you.",
      hinglish: "Maine dabbe mein '{v}' likh diya.",
      hi: "मैंने डिब्बे में '{v}' लिख दिया।"
    },
    retry_field: {
      en: "Okay, let's try again. Please say it once more.",
      hinglish: 'Koi baat nahin. Phir se boliye.',
      hi: 'कोई बात नहीं। फिर से बोलिए।'
    },
    field_fail_name: {
      en: 'I did not catch the name. Please say only your name.',
      hinglish: 'Naam samajh nahin aaya. Sirf apna naam boliye.',
      hi: 'नाम समझ नहीं आया। सिर्फ़ अपना नाम बोलिए।'
    },
    field_fail_dob: {
      en: 'I did not catch the date. Say the day, the month and the year.',
      hinglish: 'Tareekh samajh nahin aayi. Din, mahina aur saal boliye.',
      hi: 'तारीख समझ नहीं आई। दिन, महीना और साल बोलिए।'
    },
    field_fail_phone: {
      en: 'I need 10 digits. Please say the number slowly.',
      hinglish: 'Mujhe das ank chahiye. Number dheere dheere boliye.',
      hi: 'मुझे दस अंक चाहिए। नंबर धीरे धीरे बोलिए।'
    },
    field_fail_place: {
      en: 'Where to? Say station, temple, market or hospital.',
      hinglish: 'Kahan jaana hai? Station, mandir, market ya hospital boliye.',
      hi: 'कहाँ जाना है? स्टेशन, मंदिर, बाज़ार या अस्पताल बोलिए।'
    },
    type_it: {
      en: 'No problem. Please type it in the box I marked.',
      hinglish: 'Koi baat nahin. Jo dabba maine ghera hai, usme likh dijiye.',
      hi: 'कोई बात नहीं। जो डिब्बा मैंने घेरा है, उसमें लिख दीजिए।'
    },
    otp_self: {
      en: 'This is your secret code. Type it yourself. I will not look.',
      hinglish: 'Ye aapka secret code hai. Isse khud likhiye. Main nahin dekhungi.',
      hi: 'यह आपका गुप्त कोड है। इसे खुद लिखिए। मैं नहीं देखूँगी।'
    },
    otp_wrong: {
      en: 'The code is not right. Please look at the SMS and type it again.',
      hinglish: 'Code sahi nahin hai. SMS dekh kar phir se likhiye.',
      hi: 'कोड सही नहीं है। SMS देखकर फिर से लिखिए।'
    },
    submit_confirm: {
      en: 'Everything is filled. Shall I send the form?',
      hinglish: 'Sab bhar gaya. Form bhej doon?',
      hi: 'सब भर गया। फॉर्म भेज दूँ?'
    },
    money_confirm: {
      en: 'The fare is {amount} rupees, paid to RideNow. Do you want to book it?',
      hinglish: 'Kiraya {amount} rupaye hai, RideNow ko. Kya aap pakka book karna chahte hain?',
      hi: 'किराया {amount} रुपये है, RideNow को। क्या आप पक्का बुक करना चाहते हैं?'
    },
    not_sent: {
      en: 'Okay, I did not do it. Tap the bubble if you need me.',
      hinglish: 'Theek hai, maine nahin kiya. Zaroorat ho to bubble dabaiye.',
      hi: 'ठीक है, मैंने नहीं किया। ज़रूरत हो तो बबल दबाइए।'
    },
    yes_or_no: {
      en: 'Please say yes or no.',
      hinglish: 'Haan ya nahin boliye.',
      hi: 'हाँ या नहीं बोलिए।'
    },
    tap_yes_no: {
      en: 'You can also tap Yes or No below.',
      hinglish: 'Aap neeche Haan ya Nahin bhi daba sakte hain.',
      hi: 'आप नीचे हाँ या नहीं भी दबा सकते हैं।'
    },
    voice_switch: {
      en: 'Sorry, I missed that. Please say it once more.',
      hinglish: 'Maaf kijiye, sunai nahin diya. Ek baar phir boliye.',
      hi: 'माफ़ कीजिए, सुनाई नहीं दिया। एक बार फिर बोलिए।'
    },
    silence: {
      en: 'I am listening. Take your time and speak.',
      hinglish: 'Main sun rahi hoon. Aaram se boliye.',
      hi: 'मैं सुन रही हूँ। आराम से बोलिए।'
    },
    silence_stop: {
      en: 'No problem. Tap the bubble when you are ready.',
      hinglish: 'Koi baat nahin. Jab tayyar hon, bubble dabaiye.',
      hi: 'कोई बात नहीं। जब तैयार हों, बबल दबाइए।'
    },
    noise: {
      en: 'It is a bit noisy here. Hold the phone close and speak. Or type instead.',
      hinglish: 'Yahan thoda shor hai. Phone paas laakar boliye. Ya likh dijiye.',
      hi: 'यहाँ थोड़ा शोर है। फ़ोन पास लाकर बोलिए। या लिख दीजिए।'
    },
    low_conf_readback: {
      en: "I heard: '{t}'. Is that right?",
      hinglish: "Maine suna: '{t}'. Sahi hai?",
      hi: "मैंने सुना: '{t}'। सही है?"
    },
    not_understood: {
      en: 'Sorry, I did not understand. Please say it once more.',
      hinglish: 'Maaf kijiye, samajh nahin aaya. Ek baar aur boliye?',
      hi: 'माफ़ कीजिए, समझ नहीं आया। एक बार और बोलिए?'
    },
    cards: {
      en: 'No problem. Pick one below, or type it.',
      hinglish: 'Koi baat nahin. Neeche se chuniye, ya likh dijiye.',
      hi: 'कोई बात नहीं। नीचे से चुनिए, या लिख दीजिए।'
    },
    pick_card_after_no: {
      en: 'Sorry. What do you want to do? Pick one below.',
      hinglish: 'Maaf kijiye. Aap kya karna chahte hain? Neeche se chuniye.',
      hi: 'माफ़ कीजिए। आप क्या करना चाहते हैं? नीचे से चुनिए।'
    },
    wrong_tap: {
      en: 'That opened something else. No problem. Tap the back arrow at the top left.',
      hinglish: 'Ye doosra page khul gaya. Koi baat nahin. Upar baayein taraf teer ka nishaan dabaiye.',
      hi: 'यह दूसरा पेज खुल गया। कोई बात नहीं। ऊपर बाईं तरफ़ तीर का निशान दबाइए।'
    },
    wrong_app: {
      en: 'This is a different app. Tap the round home button at the bottom.',
      hinglish: 'Ye doosra app hai. Neeche gol home button dabaiye.',
      hi: 'यह दूसरा ऐप है। नीचे गोल होम बटन दबाइए।'
    },
    go_back: {
      en: 'Tap the back arrow at the top left.',
      hinglish: 'Upar baayein taraf teer ka nishaan dabaiye.',
      hi: 'ऊपर बाईं तरफ़ तीर का निशान दबाइए।'
    },
    stopped: { en: 'Okay, I stopped.', hinglish: 'Theek hai, ruk gayi.', hi: 'ठीक है, रुक गई।' },
    slow_ok: { en: 'Okay, I will speak slowly.', hinglish: 'Theek hai, dheere bolungi.', hi: 'ठीक है, धीरे बोलूँगी।' },
    paused: {
      en: 'No hurry. Tap the bubble when you are ready.',
      hinglish: 'Koi jaldi nahin. Jab tayyar hon, bubble dabaiye.',
      hi: 'कोई जल्दी नहीं। जब तैयार हों, बबल दबाइए।'
    },
    scam: {
      en: 'Stop. A bank or company never asks for your OTP. This could be a fraud. Do not share it.',
      hinglish: 'Ruk jaiye. Bank ya company kabhi OTP nahin maangti. Ye dhokha ho sakta hai. Kisi ko mat bataiye.',
      hi: 'रुक जाइए। बैंक या कंपनी कभी OTP नहीं माँगती। यह धोखा हो सकता है। किसी को मत बताइए।'
    },
    speech_down: {
      en: 'The listening service is not working right now. Please type below.',
      hinglish: 'Sunne wali service abhi nahin chal rahi. Neeche likh dijiye.',
      hi: 'सुनने वाली सेवा अभी नहीं चल रही। नीचे लिख दीजिए।'
    },
    offline: {
      en: 'The internet is not working. Please try again in a little while.',
      hinglish: 'Internet nahin chal raha. Thodi der baad try kijiye.',
      hi: 'इंटरनेट नहीं चल रहा। थोड़ी देर बाद कोशिश कीजिए।'
    },
    mic_blocked: {
      en: 'I cannot hear you. Please allow the microphone, or type instead.',
      hinglish: 'Main sun nahin pa rahi. Microphone ki permission dijiye, ya likh dijiye.',
      hi: 'मैं सुन नहीं पा रही। माइक्रोफ़ोन की अनुमति दीजिए, या लिख दीजिए।'
    },
    what_now: {
      en: 'Tell me: repeat, where, go back, or stop.',
      hinglish: 'Boliye: phir se, kahan hai, peeche, ya ruko.',
      hi: 'बोलिए: फिर से, कहाँ है, पीछे, या रुको।'
    },
    // On-screen labels
    btn_yes: { en: 'Yes', hinglish: 'Haan', hi: 'हाँ' },
    btn_no: { en: 'No', hinglish: 'Nahin', hi: 'नहीं' },
    btn_repeat: { en: 'Repeat', hinglish: 'Phir se', hi: 'फिर से' },
    btn_where: { en: 'Where?', hinglish: 'Kahan?', hi: 'कहाँ?' },
    btn_stop: { en: 'Stop', hinglish: 'Ruko', hi: 'रुको' },
    btn_type: { en: 'Type instead', hinglish: 'Likhiye', hi: 'लिखिए' },
    type_placeholder: { en: 'Type what you want...', hinglish: 'Yahan likhiye...', hi: 'यहाँ लिखिए...' },
    privacy: { en: 'MAAai is not looking', hinglish: 'MAAai nahin dekh rahi', hi: 'MAAai नहीं देख रही' }
  };

  const PLACE_LABEL = { station: 'Railway Station', mandir: 'Shiv Mandir', market: 'Main Market', hospital: 'City Hospital' };
  const PLACE_SPOKEN = {
    station: { en: ' to the railway station', hinglish: ' station ke liye', hi: ' स्टेशन के लिए' },
    mandir: { en: ' to the temple', hinglish: ' mandir ke liye', hi: ' मंदिर के लिए' },
    market: { en: ' to the market', hinglish: ' market ke liye', hi: ' बाज़ार के लिए' },
    hospital: { en: ' to the hospital', hinglish: ' hospital ke liye', hi: ' अस्पताल के लिए' }
  };

  // Who the message goes to, said in each language.
  const CONTACT_NAME = {
    rahul: { en: 'Rahul', hinglish: 'Rahul', hi: 'राहुल', gu: 'રાહુલ' },
    priya: { en: 'Priya', hinglish: 'Priya', hi: 'प्रिया', gu: 'પ્રિયા' },
    sunita: { en: 'Sunita Didi', hinglish: 'Sunita Didi', hi: 'सुनीता दीदी', gu: 'સુનીતા દીદી' }
  };
  const CONTACT_LABEL = { rahul: 'Rahul (Beta)', priya: 'Priya (Beti)', sunita: 'Sunita Didi' };

  const BOX_WHERE = {
    en: 'It is the white box I circled in orange.',
    hinglish: 'Jo safed dabba maine orange rang se ghera hai.',
    hi: 'जो सफ़ेद डिब्बा मैंने नारंगी रंग से घेरा है।'
  };

  const TASKS = {
    pension: {
      app: 'pension',
      icon: '🏛️',
      label: { en: 'Fill pension form', hinglish: 'Pension form bharna', hi: 'पेंशन फॉर्म भरना' },
      done: 'done_pension',
      steps: [
        {
          screen: 'home', kind: 'tap', target: 'app-pension',
          say: {
            en: "Tap the orange box that says 'Pension Seva'.",
            hinglish: "Orange rang ka 'Pension Seva' wala dabba dabaiye.",
            hi: "नारंगी रंग का 'Pension Seva' वाला डिब्बा दबाइए।"
          },
          where: {
            en: 'First row, in the middle. Orange colour.',
            hinglish: 'Pehli line mein, beech mein. Orange rang.',
            hi: 'पहली लाइन में, बीच में। नारंगी रंग।'
          }
        },
        {
          screen: 'pension-home', kind: 'tap', target: 'btn-apply',
          say: {
            en: "Tap the big green button that says 'Apply for Pension'.",
            hinglish: "Bada hara button dabaiye. Us par 'Apply for Pension' likha hai.",
            hi: "बड़ा हरा बटन दबाइए। उस पर 'Apply for Pension' लिखा है।"
          },
          where: {
            en: 'In the middle of the screen. Green colour.',
            hinglish: 'Screen ke beech mein. Hara rang.',
            hi: 'स्क्रीन के बीच में। हरा रंग।'
          }
        },
        { screen: 'pension-form', kind: 'fill', field: 'name', target: 'in-name', ask: 'ask_name', where: BOX_WHERE },
        { screen: 'pension-form', kind: 'fill', field: 'dob', target: 'in-dob', ask: 'ask_dob', where: BOX_WHERE },
        { screen: 'pension-form', kind: 'fill', field: 'phone', target: 'in-phone', ask: 'ask_phone', where: BOX_WHERE },
        {
          screen: 'pension-form', kind: 'tap', target: 'btn-send-otp',
          say: {
            en: "Now tap the blue button at the bottom that says 'Send OTP'.",
            hinglish: "Ab neeche neela button 'Send OTP' dabaiye.",
            hi: "अब नीचे नीला बटन 'Send OTP' दबाइए।"
          },
          where: { en: 'At the bottom. Blue colour.', hinglish: 'Sabse neeche. Neela rang.', hi: 'सबसे नीचे। नीला रंग।' }
        },
        {
          screen: 'pension-otp', kind: 'type', target: 'in-otp', sensitive: true,
          say: {
            en: 'A 4 digit code came in an SMS at the top. Type it in the box.',
            hinglish: 'Upar SMS mein 4 ank ka code aaya hai. Use dabbe mein likhiye.',
            hi: 'ऊपर SMS में 4 अंकों का कोड आया है। उसे डिब्बे में लिखिए।'
          },
          where: BOX_WHERE
        },
        {
          screen: 'pension-otp', kind: 'confirm', target: 'btn-submit', confirm: 'submit_confirm',
          where: { en: "The green 'Submit' button.", hinglish: "Hara 'Submit' button.", hi: "हरा 'Submit' बटन।" }
        }
      ]
    },

    ride: {
      app: 'ride',
      icon: '🚕',
      label: { en: 'Book a ride', hinglish: 'Ride book karna', hi: 'गाड़ी बुक करना' },
      done: 'done_ride',
      steps: [
        {
          screen: 'home', kind: 'tap', target: 'app-ride',
          say: {
            en: "Tap the black box that says 'RideNow'.",
            hinglish: "Kaale rang ka 'RideNow' wala dabba dabaiye.",
            hi: "काले रंग का 'RideNow' वाला डिब्बा दबाइए।"
          },
          where: {
            en: 'First row, on the left. Black colour.',
            hinglish: 'Pehli line mein, baayein taraf. Kaala rang.',
            hi: 'पहली लाइन में, बाईं तरफ़। काला रंग।'
          }
        },
        {
          screen: 'ride-home', kind: 'tap', target: 'in-where',
          say: {
            en: "At the top, tap the white box that says 'Where to?'.",
            hinglish: "Upar 'Where to?' likha hua safed dabba dabaiye.",
            hi: "ऊपर 'Where to?' लिखा हुआ सफ़ेद डिब्बा दबाइए।"
          },
          where: { en: 'At the top of the screen.', hinglish: 'Screen ke upar.', hi: 'स्क्रीन के ऊपर।' }
        },
        { screen: 'ride-search', kind: 'fill', field: 'place', target: 'in-search', ask: 'ask_place', where: BOX_WHERE },
        {
          screen: 'ride-search', kind: 'tap', target: (ctx) => 'res-' + (ctx.place || 'station'),
          say: (ctx) => {
            const label = PLACE_LABEL[ctx.place || 'station'];
            return {
              en: `Tap '${label}' in the list.`,
              hinglish: `List mein '${label}' dabaiye.`,
              hi: `लिस्ट में '${label}' दबाइए।`
            };
          },
          where: { en: 'Just below the white box.', hinglish: 'Safed dabbe ke theek neeche.', hi: 'सफ़ेद डिब्बे के ठीक नीचे।' }
        },
        {
          screen: 'ride-confirm', kind: 'confirm', target: 'btn-confirm-ride', confirm: 'money_confirm', money: true,
          where: { en: "The green 'Confirm Ride' button at the bottom.", hinglish: "Neeche hara 'Confirm Ride' button.", hi: "नीचे हरा 'Confirm Ride' बटन।" }
        }
      ]
    },

    chat: {
      app: 'chat',
      icon: '💬',
      label: { en: 'Message family', hinglish: 'Ghar walon ko message', hi: 'घर वालों को मैसेज', gu: 'ઘરના લોકોને મેસેજ' },
      done: 'done_chat',
      steps: [
        {
          screen: 'home', kind: 'tap', target: 'app-chat',
          say: {
            en: "Tap the green box that says 'Chat'.",
            hinglish: "Hare rang ka 'Chat' wala dabba dabaiye.",
            hi: "हरे रंग का 'Chat' वाला डिब्बा दबाइए।",
            gu: "લીલા રંગનું 'Chat' વાળું ખાનું દબાવો."
          },
          where: {
            en: 'Second row, on the right. Green colour.',
            hinglish: 'Doosri line mein, daayein taraf. Hara rang.',
            hi: 'दूसरी लाइन में, दाईं तरफ़। हरा रंग।',
            gu: 'બીજી લાઈનમાં, જમણી બાજુ. લીલો રંગ.'
          }
        },
        {
          screen: 'chat-home', kind: 'tap', target: (ctx) => 'contact-' + (ctx.contact || 'rahul'),
          say: (ctx) => {
            const label = CONTACT_LABEL[ctx.contact || 'rahul'];
            return {
              en: `Tap '${label}' in the list.`,
              hinglish: `List mein '${label}' dabaiye.`,
              hi: `लिस्ट में '${label}' दबाइए।`,
              gu: `લિસ્ટમાં '${label}' દબાવો.`
            };
          },
          where: {
            en: 'In the list, with the round photo.',
            hinglish: 'List mein, gol photo ke saath.',
            hi: 'लिस्ट में, गोल फ़ोटो के साथ।',
            gu: 'લિસ્ટમાં, ગોળ ફોટા સાથે.'
          }
        },
        { screen: 'chat-thread', kind: 'fill', field: 'msg', target: 'in-msg', ask: 'ask_msg', where: BOX_WHERE },
        {
          screen: 'chat-thread', kind: 'confirm', target: 'btn-send-msg', confirm: 'send_confirm', redoOnNo: true,
          where: {
            en: 'The round green button on the right.',
            hinglish: 'Daayein taraf gol hara button.',
            hi: 'दाईं तरफ़ गोल हरा बटन।',
            gu: 'જમણી બાજુ ગોળ લીલું બટન.'
          }
        }
      ]
    },

    font: {
      app: 'settings',
      icon: '🔠',
      label: { en: 'Make letters bigger', hinglish: 'Akshar bade karna', hi: 'अक्षर बड़े करना' },
      done: 'done_font',
      steps: [
        {
          screen: 'home', kind: 'tap', target: 'app-settings',
          say: {
            en: "Tap the grey box with the gear. It says 'Settings'.",
            hinglish: "Gear wala grey dabba dabaiye. Us par 'Settings' likha hai.",
            hi: "गियर वाला स्लेटी डिब्बा दबाइए। उस पर 'Settings' लिखा है।"
          },
          where: {
            en: 'First row, on the right. Grey colour.',
            hinglish: 'Pehli line mein, daayein taraf. Grey rang.',
            hi: 'पहली लाइन में, दाईं तरफ़। स्लेटी रंग।'
          }
        },
        {
          screen: 'settings', kind: 'tap', target: 'row-display',
          say: { en: "Tap 'Display'. It has a sun picture.", hinglish: "'Display' dabaiye. Uske paas suraj ka chitra hai.", hi: "'Display' दबाइए। उसके पास सूरज का चित्र है।" },
          where: { en: 'Third line from the top.', hinglish: 'Upar se teesri line.', hi: 'ऊपर से तीसरी लाइन।' }
        },
        {
          screen: 'display', kind: 'tap', target: 'row-font',
          say: { en: "Tap 'Font size'.", hinglish: "'Font size' dabaiye.", hi: "'Font size' दबाइए।" },
          where: { en: 'Second line from the top.', hinglish: 'Upar se doosri line.', hi: 'ऊपर से दूसरी लाइन।' }
        },
        {
          screen: 'font', kind: 'slide', target: 'slider-font',
          say: {
            en: 'Drag the round dot on the line to the right.',
            hinglish: 'Line par gol bindu ko daayein taraf khiskaiye.',
            hi: 'लाइन पर गोल बिंदु को दाईं तरफ़ खिसकाइए।'
          },
          where: { en: 'The line in the middle of the screen.', hinglish: 'Screen ke beech wali line.', hi: 'स्क्रीन के बीच वाली लाइन।' }
        }
      ]
    }
  };

  /* ---------- Gujarati ----------
   * Spoken Gujarati, the way a caring daughter talks to her mother. Respectful "તમે" forms.
   * Kept in one block so the main tables above stay easy to read.
   */
  const GU = {
    greet: 'હા, બોલો. તમારે શું કરવું છે?',
    greet_short: 'હા, બોલો.',
    listening: 'સાંભળું છું...',
    confirm_pension: 'તમારે પેન્શનનું ફોર્મ ભરવું છે. બરાબર?',
    confirm_ride: 'તમારે{to} ગાડી બુક કરવી છે. બરાબર?',
    confirm_font: 'તમારે અક્ષર મોટા કરવા છે. બરાબર?',
    ok_looking: 'સારું. હું સ્ક્રીન જોઉં છું.',
    step_prefix: 'સ્ટેપ {n}, કુલ {total}.',
    good: 'બહુ સરસ.',
    done_pension: 'થઈ ગયું! તમારું પેન્શન ફોર્મ મોકલાઈ ગયું.',
    done_ride: 'થઈ ગયું! તમારી ગાડી બુક થઈ ગઈ. ડ્રાઈવર આવે છે.',
    done_font: 'થઈ ગયું! હવે અક્ષર મોટા થઈ ગયા.',
    confirm_chat: 'તમારે {name} ને મેસેજ મોકલવો છે. બરાબર?',
    done_chat: 'થઈ ગયું! તમારો મેસેજ પહોંચી ગયો. {name} એ જોઈ પણ લીધો.',
    ask_msg: 'શું લખવું છે? તમારો મેસેજ બોલો.',
    field_fail_msg: 'મેસેજ સમજાયો નહીં. એક વાર ફરી બોલો.',
    send_confirm: "મેં લખ્યું: '{v}'. {name} ને મોકલી દઉં?",
    ask_name: 'તમારું પૂરું નામ બોલો.',
    ask_dob: 'તમારી જન્મ તારીખ બોલો. જેમ કે: દસ માર્ચ ઓગણીસો સાઠ.',
    ask_phone: 'તમારો દસ આંકડાનો મોબાઈલ નંબર બોલો.',
    ask_place: 'તમારે ક્યાં જવું છે?',
    readback_name: 'નામ: {v}. બરાબર છે?',
    readback_dob: 'જન્મ તારીખ: {v}. બરાબર છે?',
    readback_phone: 'નંબર: {v}. બરાબર છે?',
    typed_for_you: "મેં ખાનામાં '{v}' લખી દીધું.",
    retry_field: 'કંઈ વાંધો નહીં. ફરીથી બોલો.',
    field_fail_name: 'નામ સમજાયું નહીં. ફક્ત તમારું નામ બોલો.',
    field_fail_dob: 'તારીખ સમજાઈ નહીં. દિવસ, મહિનો અને વર્ષ બોલો.',
    field_fail_phone: 'મારે દસ આંકડા જોઈએ. નંબર ધીમે ધીમે બોલો.',
    field_fail_place: 'ક્યાં જવું છે? સ્ટેશન, મંદિર, બજાર કે હોસ્પિટલ બોલો.',
    type_it: 'કંઈ વાંધો નહીં. મેં જે ખાનું ગોળ કર્યું છે, એમાં લખી દો.',
    otp_self: 'આ તમારો ખાનગી કોડ છે. એ જાતે લખો. હું નહીં જોઉં.',
    otp_wrong: 'કોડ બરાબર નથી. SMS જોઈને ફરીથી લખો.',
    submit_confirm: 'બધું ભરાઈ ગયું. ફોર્મ મોકલી દઉં?',
    money_confirm: 'ભાડું {amount} રૂપિયા છે, RideNow ને. શું તમે નક્કી બુક કરવા માંગો છો?',
    not_sent: 'સારું, મેં નથી કર્યું. જરૂર હોય તો બબલ દબાવો.',
    yes_or_no: 'હા કે ના બોલો.',
    tap_yes_no: 'તમે નીચે હા કે ના પણ દબાવી શકો છો.',
    voice_switch: 'માફ કરજો, સંભળાયું નહીં. એક વાર ફરી બોલો.',
    silence: 'હું સાંભળું છું. આરામથી બોલો.',
    silence_stop: 'કંઈ વાંધો નહીં. તૈયાર હો ત્યારે બબલ દબાવજો.',
    noise: 'અહીં થોડો અવાજ છે. ફોન પાસે લાવીને બોલો. અથવા લખી દો.',
    low_conf_readback: "મેં સાંભળ્યું: '{t}'. બરાબર છે?",
    not_understood: 'માફ કરજો, સમજાયું નહીં. એક વાર ફરી બોલશો?',
    cards: 'કંઈ વાંધો નહીં. નીચેથી પસંદ કરો, અથવા લખી દો.',
    pick_card_after_no: 'માફ કરજો. તમારે શું કરવું છે? નીચેથી પસંદ કરો.',
    wrong_tap: 'આ બીજું પેજ ખૂલી ગયું. કંઈ વાંધો નહીં. ઉપર ડાબી બાજુ તીરનું નિશાન દબાવો.',
    wrong_app: 'આ બીજી એપ છે. નીચે ગોળ હોમ બટન દબાવો.',
    go_back: 'ઉપર ડાબી બાજુ તીરનું નિશાન દબાવો.',
    stopped: 'સારું, અટકી ગઈ.',
    slow_ok: 'સારું, ધીમે બોલીશ.',
    paused: 'કોઈ ઉતાવળ નથી. તૈયાર હો ત્યારે બબલ દબાવજો.',
    scam: 'અટકો. બેંક કે કંપની ક્યારેય OTP નથી માંગતી. આ છેતરપિંડી હોઈ શકે. કોઈને ના કહેશો.',
    speech_down: 'સાંભળવાની સેવા અત્યારે ચાલતી નથી. નીચે લખી દો.',
    offline: 'ઇન્ટરનેટ ચાલતું નથી. થોડી વાર પછી ફરી પ્રયત્ન કરજો.',
    mic_blocked: 'હું સાંભળી શકતી નથી. માઈકની પરવાનગી આપો, અથવા લખી દો.',
    what_now: 'બોલો: ફરીથી, ક્યાં છે, પાછળ, કે અટકો.',
    btn_yes: 'હા', btn_no: 'ના', btn_repeat: 'ફરીથી', btn_where: 'ક્યાં?', btn_stop: 'અટકો', btn_type: 'લખો',
    type_placeholder: 'અહીં લખો...', privacy: 'MAAai જોતી નથી'
  };
  Object.keys(GU).forEach((id) => { if (PHRASES[id]) PHRASES[id].gu = GU[id]; });

  PLACE_SPOKEN.station.gu = ' સ્ટેશન માટે';
  PLACE_SPOKEN.mandir.gu = ' મંદિર માટે';
  PLACE_SPOKEN.market.gu = ' બજાર માટે';
  PLACE_SPOKEN.hospital.gu = ' હોસ્પિટલ માટે';
  BOX_WHERE.gu = 'જે સફેદ ખાનું મેં નારંગી રંગથી ગોળ કર્યું છે.';

  // Per task: the label, then [say, where] for each step (null where the step has none of its own).
  const GU_TASKS = {
    pension: ['પેન્શન ફોર્મ ભરવું', [
      ["નારંગી રંગનું 'Pension Seva' વાળું ખાનું દબાવો.", 'પહેલી લાઈનમાં, વચ્ચે. નારંગી રંગ.'],
      ["મોટું લીલું બટન દબાવો. એના પર 'Apply for Pension' લખેલું છે.", 'સ્ક્રીનની વચ્ચે. લીલો રંગ.'],
      [null, null], [null, null], [null, null],
      ["હવે નીચે વાદળી બટન 'Send OTP' દબાવો.", 'સૌથી નીચે. વાદળી રંગ.'],
      ['ઉપર SMS માં 4 આંકડાનો કોડ આવ્યો છે. એને ખાનામાં લખો.', null],
      [null, "લીલું 'Submit' બટન."]
    ]],
    ride: ['ગાડી બુક કરવી', [
      ["કાળા રંગનું 'RideNow' વાળું ખાનું દબાવો.", 'પહેલી લાઈનમાં, ડાબી બાજુ. કાળો રંગ.'],
      ["ઉપર 'Where to?' લખેલું સફેદ ખાનું દબાવો.", 'સ્ક્રીનની ઉપર.'],
      [null, null],
      [(label) => `લિસ્ટમાં '${label}' દબાવો.`, 'સફેદ ખાનાની બરાબર નીચે.'],
      [null, "નીચે લીલું 'Confirm Ride' બટન."]
    ]],
    font: ['અક્ષર મોટા કરવા', [
      ["ગિયરવાળું રાખોડી ખાનું દબાવો. એના પર 'Settings' લખેલું છે.", 'પહેલી લાઈનમાં, જમણી બાજુ. રાખોડી રંગ.'],
      ["'Display' દબાવો. એની પાસે સૂરજનું ચિત્ર છે.", 'ઉપરથી ત્રીજી લાઈન.'],
      ["'Font size' દબાવો.", 'ઉપરથી બીજી લાઈન.'],
      ['લાઈન પરના ગોળ ટપકાને જમણી બાજુ ખસેડો.', 'સ્ક્રીનની વચ્ચેની લાઈન.']
    ]]
  };
  Object.keys(GU_TASKS).forEach((name) => {
    const task = TASKS[name];
    const [label, steps] = GU_TASKS[name];
    task.label.gu = label;
    steps.forEach(([say, where], i) => {
      const step = task.steps[i];
      if (typeof say === 'function') {
        const base = step.say;
        step.say = (ctx) => Object.assign(base(ctx), { gu: say(PLACE_LABEL[ctx.place || 'station']) });
      } else if (say) step.say.gu = say;
      if (where && step.where !== BOX_WHERE) step.where.gu = where;
    });
  });

  function format(template, vars) {
    return String(template).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : ''));
  }

  function phrase(id, lang, vars) {
    const p = PHRASES[id];
    if (!p) return id;
    return format(p[lang] || p.en, vars);
  }

  /* ---------- Speech text: what the voice says, not what the screen shows ----------
   * Captions stay as they are. The voice gets a version written for speaking:
   * Hinglish words go to Devanagari, so a Hindi voice says them the Hindi way
   * (not "aap-ka" with an English accent). Numbers become Hindi words, the Indian way:
   * 1960 is "उन्नीस सौ साठ", 1500 is "पंद्रह सौ", and phone digits are read one by one
   * in two groups of five. Pure functions, no browser needed.
   */

  // Hinglish (Latin letters) to Devanagari, for every word MAAai says. English loan words
  // are written the way people in India say them (फ़ॉर्म, स्टेशन, बटन).
  const HINGLISH = {
    aa: 'आ', aap: 'आप', aapka: 'आपका', aapki: 'आपकी', aapko: 'आपको', aaram: 'आराम', aaya: 'आया', aayi: 'आई',
    ab: 'अब', abhi: 'अभी', accha: 'अच्छा', akshar: 'अक्षर', ank: 'अंक', apna: 'अपना', apni: 'अपनी', aur: 'और',
    baad: 'बाद', baar: 'बार', baat: 'बात', baayein: 'बाईं', bada: 'बड़ा', bade: 'बड़े', bahut: 'बहुत',
    bataiye: 'बताइए', beech: 'बीच', bhar: 'भर', bharna: 'भरना', bhej: 'भेज', bhi: 'भी', bindu: 'बिंदु',
    boliye: 'बोलिए', bolungi: 'बोलूँगी', chahiye: 'चाहिए', chahte: 'चाहते', chal: 'चल', chala: 'चला',
    chitra: 'चित्र', chuniye: 'चुनिए', daayein: 'दाईं', daba: 'दबा', dabaiye: 'दबाइए', dabba: 'डब्बा',
    dabbe: 'डब्बे', das: 'दस', dekh: 'देख', dekhungi: 'देखूँगी', der: 'देर', dheere: 'धीरे', dhokha: 'धोखा',
    dijiye: 'दीजिए', din: 'दिन', diya: 'दिया', doon: 'दूँ', doosra: 'दूसरा', doosri: 'दूसरी', ek: 'एक',
    gaya: 'गया', gaye: 'गए', gayi: 'गई', ghera: 'घेरा', gol: 'गोल', haan: 'हाँ', hai: 'है', hain: 'हैं',
    hara: 'हरा', ho: 'हो', hon: 'हों', hoon: 'हूँ', hua: 'हुआ', isse: 'इसे', jaana: 'जाना', jab: 'जब',
    jaise: 'जैसे', jaiye: 'जाइए', jaldi: 'जल्दी', janam: 'जन्म', jo: 'जो', ka: 'का', kaala: 'काला',
    kaale: 'काले', kabhi: 'कभी', kahan: 'कहाँ', kar: 'कर', karna: 'करना', karne: 'करने', karni: 'करनी',
    ke: 'के', khiskaiye: 'खिसकाइए', khud: 'खुद', khul: 'खुल', ki: 'की', kijiye: 'कीजिए', kiraya: 'किराया',
    kisi: 'किसी', kiya: 'किया', ko: 'को', koi: 'कोई', kya: 'क्या', laakar: 'लाकर', likh: 'लिख',
    likha: 'लिखा', likhiye: 'लिखिए', liye: 'लिए', maaf: 'माफ़', maangti: 'माँगती', mahina: 'महीना',
    main: 'मैं', maine: 'मैंने', mat: 'मत', mein: 'में', mujhe: 'मुझे', naam: 'नाम', nahin: 'नहीं',
    neeche: 'नीचे', neela: 'नीला', nishaan: 'निशान', pa: 'पा', paas: 'पास', pakka: 'पक्का', par: 'पर',
    peeche: 'पीछे', pehli: 'पहली', phir: 'फिर', poora: 'पूरा', raha: 'रहा', rahi: 'रही', rang: 'रंग',
    ruk: 'रुक', ruko: 'रुको', rupaye: 'रुपये', saal: 'साल', saath: 'साठ', sab: 'सब', sabse: 'सबसे',
    safed: 'सफ़ेद', sahi: 'सही', sakta: 'सकता', sakte: 'सकते', samajh: 'समझ', sau: 'सौ', se: 'से',
    shor: 'शोर', sirf: 'सिर्फ़', sun: 'सुन', suna: 'सुना', sunai: 'सुनाई', sunne: 'सुनने', suraj: 'सूरज',
    taraf: 'तरफ़', tareekh: 'तारीख़', tayyar: 'तैयार', teer: 'तीर', teesri: 'तीसरी', theek: 'ठीक',
    thoda: 'थोड़ा', thodi: 'थोड़ी', tithi: 'तिथि', to: 'तो', unnees: 'उन्नीस', upar: 'ऊपर', us: 'उस',
    use: 'उसे', uske: 'उसके', usme: 'उसमें', wala: 'वाला', wali: 'वाली', ya: 'या', yahan: 'यहाँ', ye: 'ये',
    zaroorat: 'ज़रूरत', hare: 'हरे', bhejna: 'भेजना', likhna: 'लिखना', ne: 'ने', liya: 'लिया',
    photo: 'फ़ोटो', ghar: 'घर', walon: 'वालों', chat: 'चैट', message: 'मैसेज', rahul: 'राहुल', priya: 'प्रिया',
    // English words, said the Indian way
    amount: 'अमाउंट', app: 'ऐप', bank: 'बैंक', book: 'बुक', bubble: 'बबल', button: 'बटन', code: 'कोड',
    company: 'कंपनी', driver: 'ड्राइवर', form: 'फ़ॉर्म', gear: 'गियर', grey: 'ग्रे', home: 'होम',
    hospital: 'हॉस्पिटल', internet: 'इंटरनेट', line: 'लाइन', list: 'लिस्ट', maaai: 'माँ एआई', mandir: 'मंदिर',
    market: 'मार्केट', microphone: 'माइक्रोफ़ोन', mobile: 'मोबाइल', number: 'नंबर', of: 'ऑफ़', orange: 'ऑरेंज',
    otp: 'ओटीपी', page: 'पेज', pension: 'पेंशन', permission: 'परमिशन', phone: 'फ़ोन', ride: 'राइड',
    ridenow: 'राइड नाउ', screen: 'स्क्रीन', secret: 'सीक्रेट', service: 'सर्विस', sms: 'एसएमएस',
    station: 'स्टेशन', step: 'स्टेप', total: 'टोटल', try: 'ट्राई',
    // Months, for dates like "10 March 1960"
    january: 'जनवरी', february: 'फ़रवरी', march: 'मार्च', april: 'अप्रैल', may: 'मई', june: 'जून',
    july: 'जुलाई', august: 'अगस्त', september: 'सितंबर', october: 'अक्टूबर', november: 'नवंबर', december: 'दिसंबर'
  };

  // A few short English words that also appear in Hindi text (OTP, SMS, RideNow).
  const IN_HINDI = { otp: 'ओटीपी', sms: 'एसएमएस', ridenow: 'राइड नाउ', maaai: 'माँ एआई' };

  const HI_0_99 = ('शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस ' +
    'बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस ' +
    'छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस ' +
    'उनचास पचास इक्यावन बावन तिरेपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरेसठ चौंसठ ' +
    'पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर ' +
    'उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे ' +
    'तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे').split(' ');

  // A number in Hindi words, the way people say it. 1100 to 1999 go by hundreds
  // ("उन्नीस सौ साठ", "पंद्रह सौ"), which is how years and prices are spoken.
  function hindiNumber(n) {
    n = Math.floor(Number(n));
    if (!(n >= 0) || n >= 1e7) return String(n);
    if (n < 100) return HI_0_99[n];
    const join = (head, rest) => (rest ? head + ' ' + hindiNumber(rest) : head);
    if (n >= 1100 && n < 2000) return join(HI_0_99[Math.floor(n / 100)] + ' सौ', n % 100);
    if (n < 1000) return join(HI_0_99[Math.floor(n / 100)] + ' सौ', n % 100);
    if (n < 100000) return join(hindiNumber(Math.floor(n / 1000)) + ' हज़ार', n % 1000);
    return join(hindiNumber(Math.floor(n / 100000)) + ' लाख', n % 100000);
  }

  const DIGITS = /(?:\d[ -]?){9}\d/g;   // a 10 digit phone number, with or without spaces

  // Gujarati words for 0 to 10. Bigger numbers stay as digits; the voice reads them fine.
  const GU_0_10 = 'શૂન્ય એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ'.split(' ');

  // Phone digits one by one, in two groups of five, so they are easy to check.
  // words: false for English digits, true for Hindi words, or a list of words to use.
  function phoneSpeech(digits, words) {
    const d = digits.replace(/\D/g, '').split('');
    const list = words === true ? HI_0_99 : words;
    const word = (x) => (list ? list[Number(x)] : x);
    return d.slice(0, 5).map(word).join(' ') + ', ' + d.slice(5).map(word).join(' ');
  }

  // Swap known Hinglish words for Devanagari. Words in 'quotes' are button names
  // shown on screen, so they stay in English. Unknown words (like names) stay as they are.
  function hinglishToDevanagari(text, table) {
    return String(text).split(/('[^']*')/).map((part) => {
      if (part.charAt(0) === "'") return part.slice(1, -1);
      return part.replace(/[A-Za-z]+/g, (w) => {
        const hit = table[w.toLowerCase()];
        return hit === undefined ? w : hit;
      });
    }).join('');
  }

  // The text to speak for a line on screen. lang is 'en', 'hinglish', 'hi' or 'gu'.
  function speechText(text, lang) {
    let t = String(text || '').trim();
    if (!t) return '';
    if (lang === 'gu') {
      t = t.replace(DIGITS, (m) => phoneSpeech(m, GU_0_10)).replace(/'([^']*)'/g, '$1');
      return t.replace(/\b\d+\b/g, (m) => (Number(m) <= 10 ? GU_0_10[Number(m)] : m));
    }
    if (lang !== 'hi' && lang !== 'hinglish') return t.replace(DIGITS, (m) => phoneSpeech(m, false));
    t = t.replace(DIGITS, (m) => phoneSpeech(m, true));
    t = t.replace(/\bStep (\d+) of (\d+)/i, 'स्टेप $1, कुल $2');
    t = hinglishToDevanagari(t, lang === 'hinglish' ? HINGLISH : IN_HINDI);
    t = t.replace(/\d+/g, (m) => hindiNumber(Number(m)));
    return t.replace(/(?<!\.)\.(?!\.)(\s|$)/g, '।$1').replace(/\s+/g, ' ').trim();
  }

  const api = {
    PHRASES, TASKS, PLACE_LABEL, PLACE_SPOKEN, CONTACT_NAME, CONTACT_LABEL, HINGLISH, phrase, format,
    speechText, hindiNumber, phoneSpeech, hinglishToDevanagari
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MomTasks = api;
})(typeof self !== 'undefined' ? self : this);
