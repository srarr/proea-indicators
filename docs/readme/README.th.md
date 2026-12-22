# Kill Sheet: แบ็กเทสต์ของคุณมาจากฝีมือหรือโชค?

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Русский](README.ru.md) · ไทย

**ลากแบ็กเทสต์ของคุณไปจนกว่ามันจะ “ตาย”** แบ็กเทสต์คือการเอากฎเทรดไปเล่นซ้ำกับราคาเก่า แล้วบอกว่าจะได้กำไรเท่าไร ถ้าลอง 100 แบบแล้วเก็บแบบที่ดีที่สุดไว้ แค่โชคอย่างเดียวก็ดูเหมือนฝีมือได้ Kill Sheet นับทุกแบบที่ลอง แล้วบอกว่าเหลืออะไร: โชคทำได้ดีเท่านี้บ่อยแค่ไหน หนึ่งเทรดมีค่าจริงเท่าไร และควรปิดเมื่อไร

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**แบ็กเทสต์นี้ทำกำไร $41,804 จากราคาจริงสิบปี** มันคือค่าที่ดีที่สุดจาก 100 ค่าของกฎเดียว พอนับครบทั้ง 100 โชคทำได้ดีเท่านี้ประมาณ 1 ใน 5 ครั้ง และหนึ่งเทรดมีค่าราว $71 ไม่ใช่ $249 ห้าปีถัดมา มันขาดทุน $16,418

## ลองเลย

ไม่ต้องสมัคร ไม่ต้องมี API key และรายการเทรดไม่ออกจากเครื่องของคุณ หน้าเครื่องมือเป็นภาษาอังกฤษ แต่อ่านรายการเทรดจาก TradingView ที่ส่งออกมาในภาษาใดก็ได้

- **ในเบราว์เซอร์:** [เปิด Kill Sheet](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_th) เปิดมาก็เจอแบ็กเทสต์ข้างบนเลย ไม่ต้องมีไฟล์ กด **Kill it for me** แล้วค่อยเปิดรายการเทรดของคุณเอง
- **ในเทอร์มินัล:** `npx github:srarr/proea-indicators` แสดงตัวอย่าง เติม `trades.csv --tries 100` เพื่อตรวจของคุณเอง (ต้องมี Node 20 ขึ้นไปและ git)
- **ในแอป AI:** รัน `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp` แล้วสั่งว่า *“ตรวจ trades.csv ให้หน่อย ผมลองไปประมาณ 100 แบบ”* [Codex, Cursor, Gemini CLI และแอปอื่น](../../mcp/README.md)
- **ออฟไลน์:** ดาวน์โหลด [`kill-sheet.html`](../../kill-sheet/kill-sheet.html) (กด **Download raw file**) ทั้งหน้าอยู่ในไฟล์เดียว และไม่มีโค้ดที่ส่งข้อมูลออกไปไหน

**มีแค่ผลตอบแทนรายวันหรือเส้นเงินทุน?** ใส่ราคาของตลาดที่มันเทรดไปด้วย: `npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100` หรือเปิดทั้งสองไฟล์บนหน้าเว็บก็ได้ กรณีนี้มันนับเป็นเดือน เพราะหนึ่งวันไม่ใช่หนึ่งเทรด และหักการขึ้นลงของตลาดเองออก ถ้าไม่มีราคา หรือมีแค่เดือนละหนึ่งแถว มันจะไม่บอกว่า ALIVE เด็ดขาด

## มันบอกอะไรบ้าง

- **เป็นโชคหรือเปล่า?** ตอบเป็น ALIVE (รอด) IN DOUBT (ยังสงสัย) หรือ DEAD (ตาย) โดยนับทุกแบบที่คุณลอง ตลาดที่ขึ้นเองไม่นับเป็นฝีมือ ALIVE ไม่ใช่คำสัญญา แปลแค่ว่าไฟล์นี้ยังฆ่ามันไม่ได้
- **หนึ่งเทรดมีค่าเท่าไร?** แบ็กเทสต์ข้างบนบอกว่า $249 พอหักโชคจากการเลือกตัวที่ดีที่สุดใน 100 ออก เหลือราว $71
- **อะไรฆ่ามันได้?** ต้องลองเพิ่มอีกกี่แบบ ต้นทุนเพิ่มอีกเท่าไร หรือพลาดไม้ที่กำไรไปกี่ไม้ ถ้าตัด 21 ไม้ที่ดีที่สุดจาก 168 ไม้ออก ตัวนี้ไม่ได้กำไรเลย
- **ควรปิดเมื่อไร?** มันบอกระยะร่วงของกลยุทธ์คุณ และระยะนั้นหดลงทุกเทรดที่การร่วงยังไม่จบ เส้นนี้มีข้อเสีย: พลาด 61% ของกลยุทธ์ที่ความได้เปรียบหายไปแล้ว

**เราวัดผลจริง รวมถึงจุดที่มันพลาด** กับอัตราแลกเปลี่ยนดอลลาร์จริง แบ็กเทสต์ 115 ตัวที่คัดมาจากหลายแบบแสดงกำไรปีละ 3.95% Kill Sheet คาดไว้ 1.22% ห้าปีถัดมาได้จริง 0.24% ใกล้ขึ้น แต่ยังมองดีเกินไป [ตัวเลขทั้งหมดและข้อจำกัด (ภาษาอังกฤษ)](../../kill-sheet/README.md#does-it-work-we-measured-it)

## AI เป็นคนหากลยุทธ์ให้? นับครั้งไว้ด้วย

AI ที่ค้นหาเองจะลองหลายแบบแล้วโชว์ให้ดูแบบเดียว แบบที่มันทิ้งไปจึงต้องนับด้วย คำสั่งนี้จดทุกแบบไว้ แล้วตัดสินตัวที่ชนะจากจำนวนทั้งหมด:

```bash
npx github:srarr/proea-indicators tried "RSI 14 over 50, stop 2 ATR" --idea "rsi pullback"
npx github:srarr/proea-indicators tried "grid: RSI 5 to 30" --idea "rsi pullback" --count 26
npx github:srarr/proea-indicators trades.csv        # ตัดสินในฐานะตัวที่ดีที่สุดจาก 27 แบบ
```

## ของอื่นใน repo นี้

- [ตัวหาอินดิเคเตอร์ซ้ำ](../../overlap/README.md): RSI(14) เหนือ 50 กับราคาเหนือ EMA 27 คือสัญญาณเดียวกัน ดูว่าตัวไหนของคุณพูดเรื่องเดียวกัน
- [อินดิเคเตอร์ TradingView ฟรี 19 ตัว](../../README.md#indicators) และ[กลยุทธ์ 7 ตัว](../../README.md#strategies) เป็น Pine Script v6 เปิดซอร์สทั้งหมด

---

หน้านี้คือฉบับย่อของ[หน้าภาษาอังกฤษ](../../README.md) ถ้าไม่ตรงกันให้ยึดภาษาอังกฤษ เจอคำแปลผิด [แจ้งได้ที่ issue](https://github.com/srarr/proea-indicators/issues/new/choose) การเทรดมีความเสี่ยงขาดทุนสูง ทั้งหมดนี้เป็นเครื่องมือทางวิศวกรรม ไม่ใช่คำแนะนำการลงทุน
