/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LifeFlow } from '../types';

export const predefinedTemplatesAr: LifeFlow[] = [
  {
    id: 'peak-focus-morning-ar',
    name: 'الصباح الإنتاجي والمنشط',
    description: 'روتين صباحي مبني على العلوم السلوكية لزيادة اليقظة والتركيز العميق في بداية اليوم.',
    category: 'morning',
    isFavorite: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    nodes: [
      {
        id: 'start',
        type: 'start',
        title: 'الاستيقاظ والنهوض',
        description: 'ابدأ يومك بنشاط وتجنب الضغط على زر الغفوة (Snooze).',
        duration: 0,
        checklist: [],
        nextNodeId: 'hydrate',
        x: 80,
        y: 250
      },
      {
        id: 'hydrate',
        type: 'action',
        title: 'إعادة الترطيب والنشاط',
        description: 'اشرب كوباً كبيراً من الماء لتعويض السوائل المفقودة وتحفيز الهضم.',
        duration: 2,
        checklist: ['شرب كأساً من الماء الفاتر أو الدافئ', 'أخذ نفس عميق 5 مرات عند النافذة'],
        nextNodeId: 'check-sun',
        x: 220,
        y: 250
      },
      {
        id: 'check-sun',
        type: 'condition',
        title: 'هل الشمس طالعة؟',
        description: 'التعرض لأشعة الشمس يعيد ضبط ساعتك البيولوجية ويمنحك طاقة وحيوية.',
        duration: 0,
        checklist: [],
        yesNodeId: 'outdoor-light',
        noNodeId: 'indoor-light',
        x: 380,
        y: 250
      },
      {
        id: 'outdoor-light',
        type: 'action',
        title: 'المشي في الهواء الطلق',
        description: 'امشِ لمدة 10 دقائق في الخارج مع تعريض عينيك للضوء الطبيعي بدون النظر مباشرة للشمس.',
        duration: 10,
        checklist: ['المشي السريع حول المبنى', 'ملاحظة الطبيعة والتنفس بعمق'],
        nextNodeId: 'plan-day',
        x: 540,
        y: 150
      },
      {
        id: 'indoor-light',
        type: 'action',
        title: 'إضاءة ساطعة صناعية',
        description: 'افتح جميع الأنوار الساطعة في منزلك لتنبيه ذهنك لغياب أشعة الشمس الطبيعية.',
        duration: 5,
        checklist: ['تشغيل أضواء الغرفة كاملة', 'غسل الوجه بالماء البارد جداً'],
        nextNodeId: 'plan-day',
        x: 540,
        y: 350
      },
      {
        id: 'plan-day',
        type: 'action',
        title: 'تخطيط وتحديد المهام الثلاثة',
        description: 'اكتب أهم 3 مهام ترغب في إنجازها اليوم لتنظيم أفكارك وتوجيه طاقتك.',
        duration: 5,
        checklist: ['فتح المفكرة وكتابة المهام الرئيسية', 'ترتيب المهام حسب الأولوية', 'إغلاق المشتتات المحتملة'],
        nextNodeId: 'check-energy',
        x: 720,
        y: 250
      },
      {
        id: 'check-energy',
        type: 'condition',
        title: 'هل مستويات طاقتك مرتفعة؟',
        description: 'تحديد العمل المناسب بناءً على مستويات اليقظة الحالية.',
        duration: 0,
        checklist: [],
        yesNodeId: 'deep-work',
        noNodeId: 'light-admin',
        x: 880,
        y: 250
      },
      {
        id: 'deep-work',
        type: 'action',
        title: 'جلسة تركيز عميق (Deep Work)',
        description: 'ابدأ فوراً بأهم مهمة وصعوبة تتطلب طاقة عقلية مرتفعة دون التحقق من الرسائل.',
        duration: 45,
        checklist: ['تفعيل وضع عدم الإزعاج على الهاتف', 'تشغيل موسيقى تركيز هادئة', 'العمل المتواصل لمدة 45 دقيقة بدون انقطاع'],
        nextNodeId: 'end-success',
        x: 1040,
        y: 150
      },
      {
        id: 'light-admin',
        type: 'action',
        title: 'إنجاز مهام إدارية خفيفة',
        description: 'أنجز مهاماً روتينية بسيطة لا تتطلب تركيزاً ذهنياً عالياً حتى ينشط عقلك.',
        duration: 20,
        checklist: ['الرد على رسائل البريد الهامة', 'تنظيم مساحة العمل والمكتب', 'تحديث قائمة المهام اليومية'],
        nextNodeId: 'end-success',
        x: 1040,
        y: 350
      },
      {
        id: 'end-success',
        type: 'end',
        title: 'نهاية الروتين الصباحي',
        description: 'أنت الآن بكامل طاقتك ونشاطك وجاهز لبقية يومك العظيم!',
        duration: 0,
        checklist: [],
        x: 1200,
        y: 250
      }
    ]
  },
  {
    id: 'deep-sleep-prep-ar',
    name: 'تصفية الذهن والنوم العميق',
    description: 'مسار منطقي لتهيئة الجسم والعقل للنوم العميق وتحسين جودة الراحة الليلية.',
    category: 'wellness',
    isFavorite: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    nodes: [
      {
        id: 'start',
        type: 'start',
        title: 'بداية تهيئة النوم',
        description: 'ابدأ طقوس النوم قبل ساعة من موعد نومك المعتاد.',
        duration: 0,
        checklist: [],
        nextNodeId: 'screens-off',
        x: 80,
        y: 250
      },
      {
        id: 'screens-off',
        type: 'action',
        title: 'إطفاء الشاشات والأجهزة',
        description: 'أوقف تشغيل التلفاز، الكمبيوتر، والتحقق من الهاتف لتجنب الضوء الأزرق المنشط.',
        duration: 5,
        checklist: ['وضع الهاتف في الشاحن بعيداً عن السرير', 'تفعيل تصفية الضوء الأزرق للأجهزة المتبقية'],
        nextNodeId: 'check-mind',
        x: 220,
        y: 250
      },
      {
        id: 'check-mind',
        type: 'condition',
        title: 'هل تفكر كثيراً وذهنك مشوش؟',
        description: 'التحقق من الضغط العصبي أو كثرة الأفكار التي قد تمنعك من النوم بسرعة.',
        duration: 0,
        checklist: [],
        yesNodeId: 'brain-dump',
        noNodeId: 'light-stretching',
        x: 380,
        y: 250
      },
      {
        id: 'brain-dump',
        type: 'action',
        title: 'تفريغ الدماغ والكتابة',
        description: 'اكتب كل ما يقلقك أو تفكر فيه على ورقة خارجية للتخلص من ثقل التفكير.',
        duration: 10,
        checklist: ['احضار ورقة وقلم', 'كتابة كل المهام المقلقة لليوم التالي', 'أخذ نفس مهدئ لإقرار انتهاء اليوم'],
        nextNodeId: 'light-stretching',
        x: 540,
        y: 150
      },
      {
        id: 'light-stretching',
        type: 'action',
        title: 'تمدد خفيف واسترخاء جسدي',
        description: 'تمارين تمدد بطيئة وبسيطة لإطلاق التوتر المتراكم في العضلات والمفاصل.',
        duration: 10,
        checklist: ['تمارين تمدد للرقبة والأكتاف', 'تمدد الظهر ببطء', 'التنفس البطني العميق'],
        nextNodeId: 'read-book',
        x: 700,
        y: 250
      },
      {
        id: 'read-book',
        type: 'action',
        title: 'قراءة كتاب ورقي ملهم',
        description: 'اقرأ بضع صفحات من رواية أو كتاب غير معقد تحت إضاءة خافتة لتنشيط الرغبة في النوم الطبيعي.',
        duration: 15,
        checklist: ['اختيار كتاب ممتع وغير مثير للقلق', 'القراءة بوضعية مريحة وهادئة'],
        nextNodeId: 'end-sleep',
        x: 860,
        y: 250
      },
      {
        id: 'end-sleep',
        type: 'end',
        title: 'نوم عميق ومريح',
        description: 'أطفئ الأنوار بالكامل وتمنياتنا لك بليلة هادئة ونوم عميق ومجدد للخلايا.',
        duration: 0,
        checklist: [],
        x: 1020,
        y: 250
      }
    ]
  }
];

export const predefinedTemplatesEn: LifeFlow[] = [
  {
    id: 'peak-focus-morning-en',
    name: 'Peak Focus Morning Routine',
    description: 'A scientifically backed morning routine designed to maximize alertness and deep focus.',
    category: 'morning',
    isFavorite: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    nodes: [
      {
        id: 'start',
        type: 'start',
        title: 'Wake up and Rise',
        description: 'Get out of bed immediately. Avoid hitting the snooze button.',
        duration: 0,
        checklist: [],
        nextNodeId: 'hydrate',
        x: 80,
        y: 250
      },
      {
        id: 'hydrate',
        type: 'action',
        title: 'Rehydrate & Activate',
        description: 'Drink a large glass of water to rehydrate your body and kickstart digestion.',
        duration: 2,
        checklist: ['Drink a full glass of warm water', 'Take 5 deep breaths at the window'],
        nextNodeId: 'check-sun',
        x: 220,
        y: 250
      },
      {
        id: 'check-sun',
        type: 'condition',
        title: 'Is the sun out?',
        description: 'Getting light exposure resets your circadian clock for optimal energy.',
        duration: 0,
        checklist: [],
        yesNodeId: 'outdoor-light',
        noNodeId: 'indoor-light',
        x: 380,
        y: 250
      },
      {
        id: 'outdoor-light',
        type: 'action',
        title: 'Outdoor Morning Walk',
        description: 'Spend 10 minutes outside getting direct natural sunlight on your eyes without looking directly at the sun.',
        duration: 10,
        checklist: ['Walk briskly around the block', 'Observe nature and breathe deeply'],
        nextNodeId: 'plan-day',
        x: 540,
        y: 150
      },
      {
        id: 'indoor-light',
        type: 'action',
        title: 'Bright Artificial Light',
        description: 'Turn on all bright overhead lights in your room to signal alertness to your brain.',
        duration: 5,
        checklist: ['Turn on room lights fully', 'Wash face with ice-cold water'],
        nextNodeId: 'plan-day',
        x: 540,
        y: 350
      },
      {
        id: 'plan-day',
        type: 'action',
        title: 'Plan Your Top 3 Tasks',
        description: 'Write down the 3 most important goals for the day to structure your focus.',
        duration: 5,
        checklist: ['Open planner and write down 3 priorities', 'Rank them by impact', 'Close unnecessary digital tabs'],
        nextNodeId: 'check-energy',
        x: 720,
        y: 250
      },
      {
        id: 'check-energy',
        type: 'condition',
        title: 'Is your energy level high?',
        description: 'Match the difficulty of your next task with your current cognitive capacity.',
        duration: 0,
        checklist: [],
        yesNodeId: 'deep-work',
        noNodeId: 'light-admin',
        x: 880,
        y: 250
      },
      {
        id: 'deep-work',
        type: 'action',
        title: 'Deep Work Session',
        description: 'Dive straight into your most demanding priority without checking social media or emails.',
        duration: 45,
        checklist: ['Enable Do Not Disturb on all devices', 'Put on focus music', 'Work continuously for 45 minutes'],
        nextNodeId: 'end-success',
        x: 1040,
        y: 150
      },
      {
        id: 'light-admin',
        type: 'action',
        title: 'Light Administrative Tasks',
        description: 'Handle simpler, routine administrative tasks that do not require intense mental focus.',
        duration: 20,
        checklist: ['Reply to urgent emails', 'Clean up physical workspace', 'Review calendar appointments'],
        nextNodeId: 'end-success',
        x: 1040,
        y: 350
      },
      {
        id: 'end-success',
        type: 'end',
        title: 'Routine Completed',
        description: 'You are energized, organized, and ready for an outstanding day!',
        duration: 0,
        checklist: [],
        x: 1200,
        y: 250
      }
    ]
  }
];

// Enrich predefined coordinates if they are missing
export function enrichNodeCoordinates(nodes: any[]): any[] {
  let currentX = 100;
  let currentY = 250;
  
  return nodes.map((node) => {
    if (node.x !== undefined && node.y !== undefined) return node;
    
    const enriched = { ...node };
    enriched.x = currentX;
    enriched.y = currentY;
    
    if (node.type === 'condition') {
      currentX += 180;
    } else if (node.id === 'outdoor-light' || node.id === 'deep-work') {
      enriched.y = currentY - 100;
      enriched.x = currentX;
    } else if (node.id === 'indoor-light' || node.id === 'light-admin') {
      enriched.y = currentY + 100;
      enriched.x = currentX;
      currentX += 180;
    } else {
      currentX += 180;
    }
    
    return enriched;
  });
}
