import { createFileRoute } from '@tanstack/react-router';
import { BlockHookSlot } from '../components/common';

const HELP = `# دليل استخدام ثيم ديباج | Dibaj Theme Guide

## التثبيت والتفعيل
1. من لوحة تحكم متجرك في سلة: المظهر ← متجر الثيمات ← ابحث عن «ديباج» ← تثبيت.
2. فعّل الثيم ثم افتح «تخصيص الثيم» لضبط الهيدر والألوان وفيديو الواجهة والأقسام.

## التخصيص
- فيديو الواجهة والبنرات: يدعم فيديو هيرو واقعي للأزياء والعباءات مع إمكانية استبداله بصورة أو فيديو خاص بمتجرك.
- الألوان والخطوط: تباين مضمون بألوان ديباج الفاخرة مع التزام كامل بخط المتجر في سلة.
- الأقسام والمنتجات: ١١ قسمًا متخصصًا للأزياء والعباءات قابلة للسحب والإفلات وترتبط تلقائيًا بمنتجات وتصنيفات متجرك الحقيقية دون تكرار.

## دليل الاستخدام الكامل
https://ali5250111-boop.github.io/dibaj-salla-guide/

## الدعم الفني
- البريد الإلكتروني: ali5250111@gmail.com
نرد خلال ٢٤ ساعة.
`;

export const Route = createFileRoute('/{-$locale}/help')({
  head: () => ({ meta: [{ title: 'ديباج — دليل التاجر' }] }),
  component: HelpPage,
});

function HelpPage() {
  return (
    <>
      {/* Same app hook placement as the original informative page (`page-single`): partner apps inject here. */}
      <BlockHookSlot name="information_page.information_page" wrapper="s-information-page" className="!mt-0" />
      <article className="x-sec" style={{ paddingTop: '2rem', paddingBottom: '4rem', maxWidth: '760px', marginInline: 'auto', paddingInline: '1.25rem', lineHeight: 1.8 }}>
      <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>{HELP}</pre>
      </article>
    </>
  );
}
