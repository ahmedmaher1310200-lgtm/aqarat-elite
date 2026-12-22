/* ============================================================
   Al-Taqwa — محتوى المشروعات ودليل المناطق
   ------------------------------------------------------------
   ده محتوى تسويقي ثابت (مش بيانات وحدات من الشيت).
   المشروعات هنا نماذج للعرض — معلّمة في الصفحة كبيانات تجريبية.
   ============================================================ */
(function () {
  'use strict';

  var AREAS = [
    {
      id: 'tagamoa',
      name: { ar: 'التجمع الخامس', en: 'Fifth Settlement' },
      gov: { ar: 'القاهرة', en: 'Cairo' },
      photo: 'assets/img/u1.jpg',
      coords: [30.008, 31.491],
      desc: {
        ar: 'منطقة سكنية في القاهرة الجديدة، أغلب المعروض فيها كمبوندات ومشروعات جديدة بتسليم قريب. الشوارع واسعة والخدمات جوه الكمبوندات، وأسعار المتر فيها أعلى من المتوسط لأن معظم المباني حديثة.',
        en: 'A residential district in New Cairo where most of what is on offer sits inside compounds and new developments with near-term delivery. Wide streets, services inside the compounds, and a higher price per meter than average because most buildings are new.'
      },
      nearby: {
        ar: ['الجامعة الأمريكية بالقاهرة', 'مول كايرو فيستيفال سيتي', 'المنطقة الصناعية والتجارية', 'طريق السويس'],
        en: ['The American University in Cairo', 'Cairo Festival City Mall', 'The commercial and industrial zone', 'Suez Road']
      }
    },
    {
      id: 'maadi',
      name: { ar: 'المعادي', en: 'Maadi' },
      gov: { ar: 'القاهرة', en: 'Cairo' },
      photo: 'assets/img/u2.jpg',
      coords: [29.960, 31.250],
      desc: {
        ar: 'منطقة قديمة ومستقرة فيها شوارع هادية ومدارس كثيرة، والمباني فيها أقدم من القاهرة الجديدة. مناسبة أكتر لو بتدور على حياة قريبة من وسط البلد بميزانية أقل من الكمبوندات.',
        en: 'An established, quiet district with plenty of schools and older buildings than New Cairo. A better fit if you want to live close to the city center on a smaller budget than the compounds.'
      },
      nearby: {
        ar: ['مترو المعادي', 'كورنيش النيل', 'المدارس الدولية', 'المنطقة التجارية'],
        en: ['Maadi metro', 'The Nile corniche', 'International schools', 'The commercial strip']
      }
    },
    {
      id: 'nasr-city',
      name: { ar: 'مدينة نصر', en: 'Nasr City' },
      gov: { ar: 'القاهرة', en: 'Cairo' },
      photo: 'assets/img/u3.jpg',
      coords: [30.062, 31.340],
      desc: {
        ar: 'منطقة مركزية فيها خدمات ومكاتب ومولات، ومناسبة للمكاتب الإدارية والعيادات أكتر من السكن الهادي. المواصلات فيها سهلة والحركة طول اليوم.',
        en: 'A central district with services, offices and malls, better suited to administrative offices and clinics than to quiet family living. Transport is easy and the area is busy all day.'
      },
      nearby: {
        ar: ['مدينة نصر للمؤتمرات', 'عباس العقاد', 'مول سيتي ستارز', 'الحي العاشر'],
        en: ['The Nasr City conference center', 'Abbas El Akkad street', 'City Stars Mall', 'The Tenth District']
      }
    },
    {
      id: 'zayed',
      name: { ar: 'الشيخ زايد', en: 'Sheikh Zayed' },
      gov: { ar: 'الجيزة', en: 'Giza' },
      photo: 'assets/img/u4.jpg',
      coords: [30.020, 30.975],
      desc: {
        ar: 'امتداد عمراني غرب القاهرة، أغلب المعروض فيه كمبوندات ومشروعات جديدة. قريب من وسط البلد عن طريق محور 26 يوليو، وأسعار المتر أقل من التجمع شوية.',
        en: 'A western extension of Cairo made up mostly of compounds and new projects. Reached through the 26th of July axis, with prices per meter slightly below the Fifth Settlement.'
      },
      nearby: {
        ar: ['مول العرب', 'محور 26 يوليو', 'المدارس الدولية', 'هايبر وان'],
        en: ['Mall of Arabia', 'The 26th of July axis', 'International schools', 'Hyper One']
      }
    },
    {
      id: 'october',
      name: { ar: '6 أكتوبر', en: '6th of October' },
      gov: { ar: 'الجيزة', en: 'Giza' },
      photo: 'assets/img/u1.jpg',
      coords: [29.928, 30.918],
      desc: {
        ar: 'مدينة قائمة بذاتها فيها مناطق سكنية قديمة وكمبوندات جديدة. أسعارها أقل من زايد والتجمع، والمسافات جواها أطول فالعربية مهمة.',
        en: 'A standalone city with both older residential districts and new compounds. Prices sit below Zayed and the Fifth Settlement, and distances inside it are longer so a car matters.'
      },
      nearby: {
        ar: ['جامعة مصر للعلوم والتكنولوجيا', 'مول مصر', 'المنطقة الصناعية', 'طريق الفيوم'],
        en: ['MSA University', 'Mall of Egypt', 'The industrial zone', 'Fayoum Road']
      }
    },
    {
      id: 'smouha',
      name: { ar: 'سموحة', en: 'Smouha' },
      gov: { ar: 'الإسكندرية', en: 'Alexandria' },
      photo: 'assets/img/u2.jpg',
      coords: [31.215, 29.955],
      desc: {
        ar: 'منطقة سكنية راقية في الإسكندرية، قريبة من البحر والخدمات. العرض فيها محدود لأنها مبنية بالفعل، فالوحدات الجديدة قليلة.',
        en: 'An upmarket residential district in Alexandria close to the sea and services. Supply is limited because it is already built out, so new units are few.'
      },
      nearby: {
        ar: ['كورنيش الإسكندرية', 'سان ستيفانو', 'جامعة الإسكندرية', 'مول سيتي سنتر'],
        en: ['The Alexandria corniche', 'San Stefano', 'Alexandria University', 'City Centre Mall']
      }
    }
  ];

  var PROJECTS = [
    {
      id: 'nakheel',
      name: { ar: 'كمبوند النخيل', en: 'Nakheel Compound' },
      dev: { ar: 'شركة النخيل للتطوير العقاري', en: 'Nakheel Development' },
      areaId: 'tagamoa',
      from: 3200000,
      delivery: { ar: 'التسليم 2027', en: 'Delivery 2027' },
      photos: ['assets/img/u1.jpg', 'assets/img/u3.jpg', 'assets/img/u4.jpg'],
      blurb: {
        ar: 'كمبوند سكني في التجمع الخامس، شقق ودوبلكس بمساحات من 120 لـ 220 متر، ومساحات خضراء جوه الكمبوند.',
        en: 'A residential compound in the Fifth Settlement with apartments and duplexes from 120 to 220 sqm and green space inside the compound.'
      },
      amenities: {
        ar: ['أمن 24 ساعة', 'مساحات خضراء', 'حمام سباحة', 'جراج تحت الأرض', 'نادي رياضي', 'منطقة تجارية'],
        en: ['24-hour security', 'Green space', 'Swimming pool', 'Underground parking', 'Gym', 'Retail area']
      },
      unitTypes: [
        { name: { ar: 'شقة 2 غرف', en: '2-bedroom apartment' }, size: 120, price: 3200000 },
        { name: { ar: 'شقة 3 غرف', en: '3-bedroom apartment' }, size: 165, price: 4350000 },
        { name: { ar: 'دوبلكس 4 غرف', en: '4-bedroom duplex' }, size: 220, price: 6100000 }
      ]
    },
    {
      id: 'maadi-residence',
      name: { ar: 'ريزيدنس المعادي', en: 'Maadi Residence' },
      dev: { ar: 'شركة الدلتا للتطوير', en: 'Delta Development' },
      areaId: 'maadi',
      from: 2750000,
      delivery: { ar: 'التسليم 2026', en: 'Delivery 2026' },
      photos: ['assets/img/u2.jpg', 'assets/img/u1.jpg', 'assets/img/u4.jpg'],
      blurb: {
        ar: 'مبنى سكني صغير في المعادي، شقق بمساحات من 95 لـ 150 متر، تسليم قريب وخدمات أساسية جوه المبنى.',
        en: 'A small residential building in Maadi with apartments from 95 to 150 sqm, near-term delivery and basic services inside the building.'
      },
      amenities: {
        ar: ['أسانسير', 'أمن', 'جراج', 'سطح مشترك'],
        en: ['Elevator', 'Security', 'Parking', 'Shared roof']
      },
      unitTypes: [
        { name: { ar: 'شقة 2 غرف', en: '2-bedroom apartment' }, size: 95, price: 2750000 },
        { name: { ar: 'شقة 3 غرف', en: '3-bedroom apartment' }, size: 150, price: 3900000 }
      ]
    },
    {
      id: 'zayed-heights',
      name: { ar: 'زايد هايتس', en: 'Zayed Heights' },
      dev: { ar: 'شركة الأفق العقارية', en: 'Horizon Real Estate' },
      areaId: 'zayed',
      from: 4100000,
      delivery: { ar: 'التسليم 2028', en: 'Delivery 2028' },
      photos: ['assets/img/u4.jpg', 'assets/img/u2.jpg', 'assets/img/u3.jpg'],
      blurb: {
        ar: 'مشروع سكني في الشيخ زايد، شقق بمساحات من 140 لـ 200 متر على محور 26 يوليو، بأنظمة سداد على 8 سنين.',
        en: 'A residential project in Sheikh Zayed with apartments from 140 to 200 sqm on the 26th of July axis, with payment plans over 8 years.'
      },
      amenities: {
        ar: ['أمن 24 ساعة', 'حمام سباحة', 'نادي رياضي', 'منطقة أطفال', 'جراج', 'مولد كهرباء'],
        en: ['24-hour security', 'Swimming pool', 'Gym', 'Kids area', 'Parking', 'Backup generator']
      },
      unitTypes: [
        { name: { ar: 'شقة 3 غرف', en: '3-bedroom apartment' }, size: 140, price: 4100000 },
        { name: { ar: 'شقة 4 غرف', en: '4-bedroom apartment' }, size: 200, price: 5750000 }
      ]
    }
  ];

  window.AQ_CONTENT = { areas: AREAS, projects: PROJECTS };
})();
