# Ghost Days: ราคาจะถึงเป้าก่อน หรือโดนสต็อปก่อน?

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Русский](README.ru.md) · ไทย

**ตำราบอกว่าราคาจะถึงเป้า 2R ก่อนโดนสต็อป 33 ใน 100 ครั้ง แต่หลังช่วงเช้าที่ราคานิ่ง และเหลือเวลาอีก 10 ชั่วโมงก่อนจบวัน ตัวเลขออกมาเป็น 18** ตำราลืมไปว่าวันเทรดมีเวลาจบ ใส่จุดเข้า สต็อป และเป้า แล้วดูโอกาสของไม้คุณเอง แต่ละวันในอดีตจากข้อมูลของคุณคือผี (ghost) หนึ่งตัว มันเริ่มจากราคาของคุณ ณ เวลาเดียวกันของวัน แล้วคุณจะเห็นว่ามันแตะเส้นไหนก่อน นี่คือโอกาสที่ได้มาโดยไม่มีความได้เปรียบเลย เซ็ตอัปของคุณต้องทำได้ดีกว่านี้

**[ลองกับไม้ของคุณเอง →](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_th_ghost-days)** ฟรี ใช้สัญญาอนุญาต MIT ไม่ต้องสมัคร ไม่ต้องติดตั้ง หน้าเครื่องมือเป็นภาษาอังกฤษ เปิดมามี ETH กับ BTC ให้แล้ว ลากเส้นได้ทันที ถ้าจะดู NQ ทองคำ หรือหุ้น ให้ลากไฟล์ที่ส่งออกจากกราฟของคุณมาวาง ต้องมี 64 วันขึ้นไป ข้อมูลราคาของคุณไม่ออกไปจากหน้านี้

**มีแบ็กเทสต์อยู่ ไม่ใช่ไม้ที่จะเข้า?** ไปที่ [Kill Sheet](#kill-sheet-แบ็กเทสต์ของคุณมาจากฝีมือหรือโชค) ได้เลย

<p align="center">
  <a href="https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_th_shot">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="../../assets/ghost-days-page-dark.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="../../assets/ghost-days-page-light.webp">
      <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-drag-dark.webp">
      <img src="../../assets/ghost-days-drag-light.webp" width="100%" alt="The page, open on Ethereum on 18 December 2026 at 14:00. 319 real past days run on from the entry at 1,424, each also upside down. They pile up where they end: 40 in 100 at the stop first, 18 at the target first, 42 at neither by midnight. A hand drags the target from 2R to 1R, and it comes first 38 times in 100. Then to 2.6R: 11 times.">
    </picture>
  </a>
</p>

**หรือดูในเทอร์มินัลได้เลย** คำสั่งบรรทัดเดียว ไม่ต้องมีไฟล์ ไม่ต้องสมัคร แต่ต้องมี Node 20 ขึ้นไปและ git

```bash
npx github:srarr/proea-indicators ghost-days
```

คำสั่งนี้แสดงโอกาสของไม้ในภาพ เติม `open` ต่อท้ายเพื่อลากเส้นเอง หรือเติม `prices.csv --stop 20 --target 40` เพื่อใช้ข้อมูลราคาของคุณเอง ผลลัพธ์เป็นภาษาอังกฤษ

ในภาพคือ ETH วันที่ 18 ธันวาคม เวลา 14:00 หลังช่วงเช้าที่ราคานิ่ง พอขยับเป้าจาก 2R เข้ามาที่ 1R ราคาถึงเป้าก่อน 38 ใน 100 ครั้ง จากเดิมที่ได้ 18 ครั้ง ส่วนที่โดนสต็อปก่อนยังบ่อยพอ ๆ กับเดิม Ghost Days อ่านไฟล์ที่ส่งออกจาก TradingView, MetaTrader, NinjaTrader และ Sierra Chart ได้ หลังจากนั้นแค่พิมพ์เช้าละหนึ่งบรรทัด: ราคาตอนนี้ กับราคาสูงสุดและต่ำสุดของวันนี้

## ไม้เดียวกัน ไล่ดูทีละชั่วโมง

สต็อปอยู่ห่างหนึ่งในห้าของระยะที่ราคาวิ่งในวันปกติ เป้าอยู่ที่ 2R และทุกไม้ปิดเมื่อจบวัน ที่เปลี่ยนมีแค่ชั่วโมงที่เข้า ภาพนี้นับทุกวัน รวมวันที่ตลาดวิ่งแรงด้วย ตอนเหลือ 10 ชั่วโมงจึงเป็น 24 แต่ข้างบนเป็น 18

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-dark.svg">
    <img src="../../assets/ghost-days-light.svg" width="100%" alt="3 hours left? 2R comes first 7 times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over 1,000 real days of each, 100 of them drawn for each hour. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69. Before costs the average trade came to 0.0R at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.">
  </picture>
</p>

**ทั้งหมดนี้คือโชค เซ็ตอัปที่ดีต้องชนะโชคให้ได้** ตอนเหลือ 10 ชั่วโมง แปลว่าต้องได้มากกว่า 24 ใน 100 ไม่ใช่มากกว่า 33 และถ้าเห็น 7 ใน 100 ตอนเหลือ 3 ชั่วโมง ก็ไม่ได้แปลว่าขาดทุน เพราะไม้ส่วนใหญ่ที่เข้าตอนนั้นไม่แตะเส้นไหนเลย และก่อนหักต้นทุน เฉลี่ยแล้วออกมาใกล้เท่าทุน ไม่ว่าจะเข้าชั่วโมงไหน เป้าที่ใกล้กว่าจึงถึงบ่อยกว่า แต่ลำพังแค่นั้นไม่ได้ทำให้ได้เงินมากขึ้น

**แล้วโอกาสที่บอกไว้ตรงไหม?** เรา[เขียนไว้ก่อนทดสอบ](../../ghost-days/PREREG.md)ว่าแบบไหนถือว่าไม่ผ่าน: คลาดเกิน 3 ครั้งใน 100 พอทดสอบกับวันที่ไม่เคยใช้ตั้งค่ามาก่อน ค่าที่คลาดมากที่สุดคือ ETH 2.9, BTC 0.9 และ ARB 1.7 ส่วนโอกาสที่คิดจากการสุ่มสลับแท่งเทียนทีละแท่ง คลาดไป 15.1, 15.2 และ 10.6 ตามลำดับ จะเห็นว่า ETH ผ่านแบบเฉียดฉิว สูตรที่รู้ว่าวันนี้ตลาดวิ่งแรงแค่ไหนก็ทำได้ใกล้เคียงกับผี แปลว่าความแม่นส่วนใหญ่มาจากการรู้เรื่องนี้ [ตัวเลขทั้งหมดและข้อจำกัด (ภาษาอังกฤษ)](../../ghost-days/README.md)

**แล้วไม้ที่คุณเทรดไปแล้วล่ะ ชนะโชคหรือเปล่า?** นั่นคือคำถามถัดไป และเครื่องมือที่ตอบเรื่องนี้ต้องเสียเงิน [Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_th_ghost-desk) เอาทุกไม้ที่คุณเทรดไปเทียบกับผีของไม้นั้นเอง แล้วแยกผลออกเป็นตลาด ราคาที่ได้จริง ทิศทาง จังหวะเข้า การออก และต้นทุน หน้าเครื่องมือเป็นภาษาอังกฤษ

## Kill Sheet: แบ็กเทสต์ของคุณมาจากฝีมือหรือโชค?

**ลากแบ็กเทสต์ของคุณไปจนกว่ามันจะ “ตาย”** แบ็กเทสต์คือการเอากฎเทรดไปเล่นซ้ำกับราคาเก่า แล้วบอกว่าจะได้กำไรเท่าไร ถ้าลอง 100 แบบแล้วเก็บแบบที่ดีที่สุดไว้ แค่โชคอย่างเดียวก็ดูเหมือนฝีมือได้ Kill Sheet นับทุกแบบที่ลอง แล้วบอกว่าเหลืออะไร: โชคทำได้ดีเท่านี้บ่อยแค่ไหน หนึ่งเทรดมีค่าจริงเท่าไร และควรปิดเมื่อไร

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**แบ็กเทสต์นี้ทำกำไร $41,804 จากราคาจริงสิบปี** มันคือค่าที่ดีที่สุดจาก 100 ค่าของกฎเดียว พอนับครบทั้ง 100 โชคทำได้ดีเท่านี้ประมาณ 1 ใน 5 ครั้ง และหนึ่งเทรดมีค่าราว $71 ไม่ใช่ $249 ห้าปีถัดมา มันขาดทุน $16,418

### ลองเลย

ไม่ต้องสมัคร ไม่ต้องมี API key และรายการเทรดไม่ออกจากเครื่องของคุณ หน้าเครื่องมือเป็นภาษาอังกฤษ แต่อ่านรายการเทรดจาก TradingView ที่ส่งออกมาในภาษาใดก็ได้

- **ในเบราว์เซอร์:** [เปิด Kill Sheet](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_th) เปิดมาก็เจอแบ็กเทสต์ข้างบนเลย ไม่ต้องมีไฟล์ กด **Kill it for me** แล้วค่อยเปิดรายการเทรดของคุณเอง
- **ในเทอร์มินัล:** `npx github:srarr/proea-indicators` แสดงตัวอย่าง เติม `trades.csv --tries 100` เพื่อตรวจของคุณเอง (ต้องมี Node 20 ขึ้นไปและ git)
- **ในแอป AI:** รัน `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp` แล้วสั่งว่า *“ตรวจ trades.csv ให้หน่อย ผมลองไปประมาณ 100 แบบ”* [Codex, Cursor, Gemini CLI และแอปอื่น](../../mcp/README.md) แอปจะได้ตัวเลขผลตรวจไป ส่วนรายการเทรดที่คุณวางลงในแชตก็จะถูกส่งไปที่แอปด้วย ให้บอกที่อยู่ไฟล์แทน
- **ออฟไลน์:** ดาวน์โหลด [`kill-sheet.html`](../../kill-sheet/kill-sheet.html) (กด **Download raw file**) ทั้งหน้าอยู่ในไฟล์เดียว และไม่มีโค้ดที่ส่งข้อมูลออกไปไหน

**มีแค่ผลตอบแทนรายวันหรือเส้นเงินทุน?** ใส่ราคาของตลาดที่มันเทรดไปด้วย: `npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100` หรือเปิดทั้งสองไฟล์บนหน้าเว็บก็ได้ กรณีนี้มันนับเป็นเดือน เพราะหนึ่งวันไม่ใช่หนึ่งเทรด และหักการขึ้นลงของตลาดเองออก ถ้าไม่มีราคา หรือมีแค่เดือนละหนึ่งแถว มันจะไม่บอกว่า ALIVE เด็ดขาด

### มันบอกอะไรบ้าง

- **เป็นโชคหรือเปล่า?** ตอบเป็น ALIVE (รอด) IN DOUBT (ยังสงสัย) หรือ DEAD (ตาย) โดยนับทุกแบบที่คุณลอง ถ้าไฟล์มีราคา เวลา ทิศทาง และขนาดของแต่ละเทรด และแต่ละตลาดถูกเทรดอย่างน้อยห้าครั้ง ตลาดที่ขึ้นเองไม่นับเป็นฝีมือ ออปชันไม่อยู่ในการทดสอบนี้ ALIVE ไม่ใช่คำสัญญา แปลแค่ว่าไฟล์นี้ยังฆ่ามันไม่ได้
- **หนึ่งเทรดมีค่าเท่าไร?** แบ็กเทสต์ข้างบนบอกว่า $249 พอหักโชคจากการเลือกตัวที่ดีที่สุดใน 100 ออก เหลือราว $71
- **อะไรฆ่ามันได้?** ต้องลองเพิ่มอีกกี่แบบ ต้นทุนเพิ่มอีกเท่าไร หรือพลาดไม้ที่กำไรไปกี่ไม้ ถ้าตัด 21 ไม้ที่ดีที่สุดจาก 168 ไม้ออก ตัวนี้ไม่ได้กำไรเลย
- **ควรปิดเมื่อไร?** มันบอกระยะร่วงของกลยุทธ์คุณ และระยะนั้นหดลงทุกเทรดที่การร่วงยังไม่จบ ถ้าขนาดไม้โตตามพอร์ต มันจะเป็นเส้นหมายที่คุณยกขึ้นหลังจบแต่ละเทรด เส้นนี้มีข้อเสีย: พลาด 61% ของกลยุทธ์ที่ความได้เปรียบหายไปแล้ว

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

หน้านี้คือฉบับย่อของ[หน้าภาษาอังกฤษ](../../README.md) ถ้าไม่ตรงกันให้ยึดภาษาอังกฤษ เครื่องเป็นผู้แปล และยังไม่มีเจ้าของภาษาตรวจ เจอคำแปลผิด [แจ้งได้ที่ issue](https://github.com/srarr/proea-indicators/issues/new/choose) การเทรดมีความเสี่ยงขาดทุนสูง ทั้งหมดนี้เป็นเครื่องมือทางวิศวกรรม ไม่ใช่คำแนะนำการลงทุน
