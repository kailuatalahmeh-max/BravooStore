/*
  The store policies text (Arabic as written by the store owner, and its
  English translation). {{name}} values are filled from Store settings:
  storeName, from, to (contact hours), whatsapp, currency, shippingFee.

  An item is a string, or { text, needs, free }:
  - needs: the values it needs; with one missing (no contact hours, no
    WhatsApp number) the line is hidden
  - free:  the text to show instead when the shipping fee is 0
*/
export const POLICIES = {
  ar: {
    title: "سياسات متجر {{storeName}}",
    updated: "آخر تحديث: 25/12/2026",
    sections: [
      {
        title: "1. التواصل",
        items: [
          { text: "ساعات التواصل: من {{from}} إلى {{to}}، من السبت إلى الخميس.", needs: ["from", "to"] },
          { text: "واتساب: {{whatsapp}}", needs: ["whatsapp"] },
          "نرد على الرسائل خلال يوم عمل واحد.",
        ],
      },
      {
        title: "2. الطلب والدفع",
        items: [
          "الأسعار بعملة {{currency}}، ولا تشمل رسوم التوصيل.",
          "طريقة الدفع المتاحة: الدفع نقدًا عند الاستلام.",
          "بعد إرسال الطلب يظهر لك رمز تأكيد. أرسله إلينا عبر واتساب خلال 24 ساعة، وإلا يُلغى الطلب تلقائيًا.",
        ],
      },
      {
        title: "3. التوصيل",
        items: [
          "نوصل إلى المحافظات والمدن التي تظهر لك عند إتمام الطلب.",
          "مدة التوصيل المعتادة: 3 أيام عمل من تأكيد الطلب.",
          {
            text: "رسوم التوصيل: {{shippingFee}} لكل طرد. يظهر عدد الطرود والمبلغ الكامل قبل إرسال الطلب.",
            free: "التوصيل مجاني حاليًا. يظهر المبلغ الكامل قبل إرسال الطلب.",
          },
          "قد تُضاف رسوم على الطلبات التي يزيد وزنها عن 20 كغم. نبلغك بها قبل الشحن، ولك الموافقة أو إلغاء الطلب مجانًا.",
        ],
      },
      {
        title: "4. الإلغاء",
        items: [
          "يمكنك إلغاء الطلب مجانًا من صفحة \"طلباتي\" قبل أن يقبله المتجر.",
          "بعد قبول الطلب وقبل تسليمه لشركة التوصيل، تواصل معنا عبر واتساب لإلغائه مجانًا.",
          "بعد تسليمه لشركة التوصيل لا يمكن إلغاؤه، وتطبق سياسة التبديل والإرجاع.",
        ],
      },
      {
        title: "5. التبديل والإرجاع",
        items: [
          "مدة طلب التبديل: 24 ساعة من الاستلام.",
          "مدة طلب الإرجاع: 24 ساعة من الاستلام.",
          "يجب أن يكون المنتج غير مستخدم، وبتغليفه الأصلي، مع رمز الطلب.",
          "يتحمل الزبون رسوم التوصيل إذا كان السبب تغيير الرأي.",
          "المنتجات المصنوعة حسب الطلب لا تُبدل ولا تُرجع إلا إذا كانت معيبة.",
        ],
      },
      {
        title: "6. المنتجات التالفة أو الخاطئة",
        items: [
          "أبلغنا خلال 48 ساعة من الاستلام، مع صورة للمنتج ورمز الطلب.",
          "نستبدل المنتج أو نعيد المبلغ حسب اختيارك، ويتحمل المتجر رسوم التوصيل.",
        ],
      },
      {
        title: "7. استرداد المبلغ",
        items: [
          "نعيد المبلغ خلال 7 أيام عمل من استلام المنتج وفحصه.",
          "طريقة الاسترداد: نقدًا أو بتحويل بنكي.",
        ],
      },
      {
        title: "8. الخصوصية",
        items: [
          "نجمع الاسم ورقم الهاتف والمحافظة والمدينة لتنفيذ الطلب والتواصل معك.",
          "نشارك بيانات التوصيل اللازمة مع شركة التوصيل، ولا نبيع بياناتك لأي جهة.",
          "نحفظ في متصفحك معرّفًا لسلتك ورموز طلباتك ورقم الهاتف المستخدم فيها، لتظهر في صفحة \"طلباتي\". ونستخدم معرّف السلة أيضًا لإحصاء مشاهدات المنتجات.",
          "لطلب تعديل بياناتك أو حذفها، تواصل معنا عبر واتساب.",
        ],
      },
      {
        title: "9. تعديل السياسات",
        items: [
          "قد نحدّث هذه السياسات، وتطبق على كل طلب النسخة المنشورة وقت تقديمه.",
        ],
      },
    ],
  },

  en: {
    title: "{{storeName}} store policies",
    updated: "Last updated: 25/12/2026",
    sections: [
      {
        title: "1. Contact",
        items: [
          { text: "Contact hours: from {{from}} to {{to}}, Saturday to Thursday.", needs: ["from", "to"] },
          { text: "WhatsApp: {{whatsapp}}", needs: ["whatsapp"] },
          "We answer messages within one working day.",
        ],
      },
      {
        title: "2. Ordering and payment",
        items: [
          "Prices are in {{currency}} and do not include the delivery fee.",
          "Payment method: cash on delivery.",
          "After you send an order, you get a confirmation code. Send it to us on WhatsApp within 24 hours, or the order is cancelled automatically.",
        ],
      },
      {
        title: "3. Delivery",
        items: [
          "We deliver to the governorates and cities you see at checkout.",
          "Usual delivery time: 3 working days from order confirmation.",
          {
            text: "Delivery fee: {{shippingFee}} per package. The number of packages and the full amount are shown before you send the order.",
            free: "Delivery is free for now. The full amount is shown before you send the order.",
          },
          "An extra fee may apply to orders over 20 kg. We tell you before shipping, and you can accept it or cancel the order for free.",
        ],
      },
      {
        title: "4. Cancellation",
        items: [
          "You can cancel an order for free from the \"My orders\" page before the store accepts it.",
          "After the store accepts it and before it goes to the delivery company, contact us on WhatsApp to cancel it for free.",
          "After it goes to the delivery company, it can't be cancelled, and the exchange and return policy applies.",
        ],
      },
      {
        title: "5. Exchanges and returns",
        items: [
          "Exchange requests: within 24 hours of delivery.",
          "Return requests: within 24 hours of delivery.",
          "The product must be unused, in its original packaging, with the order code.",
          "The customer pays the delivery fee if the reason is a change of mind.",
          "Made-to-order products can't be exchanged or returned unless they are faulty.",
        ],
      },
      {
        title: "6. Damaged or wrong products",
        items: [
          "Tell us within 48 hours of delivery, with a photo of the product and the order code.",
          "We replace the product or refund you, as you choose, and the store pays the delivery fee.",
        ],
      },
      {
        title: "7. Refunds",
        items: [
          "We refund within 7 working days after we receive and check the product.",
          "Refund method: cash or bank transfer.",
        ],
      },
      {
        title: "8. Privacy",
        items: [
          "We collect your name, phone number, governorate and city to fulfil your order and contact you.",
          "We share the needed delivery details with the delivery company, and we never sell your data.",
          "Your browser keeps an ID for your cart, your order codes and the phone number used with them, so they show on the \"My orders\" page. We also use the cart ID to count product views.",
          "To change or delete your data, contact us on WhatsApp.",
        ],
      },
      {
        title: "9. Changes to these policies",
        items: [
          "We may update these policies. Each order follows the version published when it was made.",
        ],
      },
    ],
  },
};
