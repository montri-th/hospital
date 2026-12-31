# CityMETER · Hospital — data and method

How `data/hospitals.json` is built, what one row and one figure mean, and what the demo never claims. Every number below
is a snapshot of release 0.1.0 (data built 2026-11-05 from the research master as read on 2026-11-05 and the production
points retrieved the same day); the page computes everything from the data at run time, so these are fixtures, not
constants.

## วิธีนับ — อ่านตัวเลขในหน้าอย่างไร

หน้าจอไม่มีคำเตือน (กฎเจ้าของ ต่อจาก CityMETER · Hotel 0.3.1: งดข้อความเตือนบนจอ) ทุกบรรทัดที่มาท้ายแผงมีลิงก์ “วิธีนับ” มาที่นี่ ขอบเขตของตัวเลขอยู่ตรงนี้ที่เดียว

- **เตียง** = จำนวนเตียงที่ทะเบียนสถานพยาบาล HCODE รายงาน (`official_reported_beds_text`) รวมต่อพื้นที่ ไม่ใช่เตียงที่เปิดใช้จริง เตียงว่าง อัตราครองเตียง หรือขนาดตลาด สถานพยาบาลที่ทะเบียนรายงานว่าไม่มีเตียง (หน่วยปฐมภูมิ คลินิก) นับเป็น 0 เตียง ส่วนที่ไม่ทราบจำนวนเตียงไม่นับเป็น 0 (แยกเป็น “ไม่ทราบ” ลายทแยง)
- **แห่ง** = หนึ่งรายการของทะเบียน (ชุด Hospital ของ CityMETER production หรือทะเบียน HCODE) ที่เจ้าของอนุมัติเข้าขอบเขต ยังไม่ได้ตรวจภาคสนามว่ายังเปิดอยู่ ชุดข้อมูลเป็น research master ไม่ใช่สำมะโนสถานพยาบาลที่ไม่ซ้ำกัน
- **หมุดบนแผนที่** = จุดของชุด Hospital ใน CityMETER production (12,516 แห่ง) แสดง 12,496 แห่ง อีก 20 แห่งจุดอยู่นอกจังหวัดที่ขึ้นทะเบียนเกิน 2 กม. จึงพักหมุดไว้จนกว่าจะตรวจ แต่ยังนับในทุกยอดของพื้นที่ (ข้อ 4) รายการจาก HCODE ส่วนใหญ่เป็นคลินิก ไม่มีหมุด แต่นับในเขต/อำเภอและรายชื่อตามทะเบียน “สถานพยาบาลบนแผนที่รอบ 5 กม.” และตัวเลขรอบสถานีนับเฉพาะที่มีหมุด
- **สัดส่วนของจังหวัด** = เตียง (หรือแห่ง) ในพื้นที่ ÷ ทั้งจังหวัดในตัวกรอง
- **ใกล้รถไฟฟ้า** = ห่างจุดอ้างอิงของสถานีที่เปิดแล้วไม่เกิน 500 ม. เป็นระยะตรง ไม่ใช่ระยะเดินหรือเวลาเดินทาง นับเฉพาะสถานพยาบาลที่มีหมุด (ตัวตั้งและตัวหารอยู่ในคำอธิบายของแต่ละแท่ง)
- **สังกัด / ระดับ** = ตามทะเบียน HCODE (ระดับ A · S · M1 · M2 · F1 · F2 · F3 ของแผนพัฒนาระบบบริการสุขภาพ)
- **มาตรฐาน HA / JCI** = หลักฐานที่สถาบันรับรองเผยแพร่ (ขั้น HA และวันที่ออก–หมดอายุ, โปรแกรม JCI และวันที่มีผล) ไม่ใช่อันดับคุณภาพหรือผลการรักษา สถานพยาบาลที่ไม่มีชิปมาตรฐานคือไม่พบหลักฐานในชีต ไม่ได้แปลว่าไม่ผ่านมาตรฐาน
- **ราคาแล็บ 6 รายการ** = ราคาที่กรมการค้าภายใน (DIT) เผยแพร่ของ CBC · ตรวจปัสสาวะ · ไขมันในเลือด · BUN · ครีเอตินิน · น้ำตาลในเลือด ตรวจ 31 ต.ค. 2569 วันที่มีผลไม่ระบุในแหล่ง ผลรวมและระดับ (ต่ำมาก…สูงมาก) เทียบกับ 262 แห่งที่มีครบ 6 รายการเท่านั้น ไม่ใช่ราคาทั้งโรงพยาบาล ค่ารักษาจริง หรือแพ็กเกจ แสดงรายแห่ง ไม่รวมหรือเฉลี่ยข้ามแห่ง
- **บริการ** = สาขาที่เว็บไซต์ของผู้ให้บริการระบุ บริการตามทะเบียน สปสช. และโปรแกรมที่ได้รับรอง ตามที่ชีตบันทึก (1,409 แห่ง) ไม่มีรายการ ≠ ไม่มีบริการ
- **ประกันสังคม 2569** = สถานพยาบาลที่สำนักงานประกันสังคมระบุเป็นสถานพยาบาลหลักใน “รายชื่อสถานพยาบาลประกันสังคม ประจำปี 2569 แยกตามจังหวัด” (ประกาศ 23 ธ.ค. 2568) จับคู่กับรายการของชุดข้อมูลทีละแถวด้วยรหัสที่ตรวจแล้ว ไม่ใช้ชื่อ (273 แห่ง 77 จังหวัด, §7d) สถานพยาบาลที่ไม่มีป้ายไม่ได้แปลว่าไม่รับผู้ประกันตน รายชื่อนี้ระบุเฉพาะสถานพยาบาลหลัก กรณีฉุกเฉิน การส่งต่อ และสถานพยาบาลเครือข่ายอยู่นอกรายชื่อ · **มีสถานพยาบาลเครือข่าย** = เครื่องหมาย * ในรายชื่อ (เชิงอรรถ “*มีสถานพยาบาลเครือข่าย”) · **รับผู้ประกันตนได้ N คน** = ตัวเลขในรายชื่อสถานพยาบาลเอกชนที่ผู้ประกันตนต้องการเปลี่ยน/เลือก ข้อมูล ณ 1 พ.ย. 2569 (สำนักจัดระบบบริการทางการแพทย์) มีเฉพาะสถานพยาบาลเอกชน 99 แห่ง (98 แห่งพิมพ์ตัวเลข 1 แห่งพิมพ์ว่า “เต็ม”) แหล่งระบุว่าจำนวนนี้เพิ่มหรือลดตลอดเวลา ไม่ใช่จำนวนเตียง จำนวนผู้ประกันตนที่เลือกอยู่ หรือส่วนแบ่ง ไม่รวมข้ามแห่ง
- **เครือข่าย สปสช.** = บทบาทของหน่วยบริการในข้อมูลเปิดเครือข่ายหน่วยบริการ สปสช. (mastercupuc ปีงบ 2568 ไตรมาส 3) ตามที่ CityMETER production จัดกลุ่ม: หน่วยบริการประจำ / แม่ข่าย · หน่วยปฐมภูมิ · หน่วยรับส่งต่อเฉพาะ · ไม่พบในเครือข่าย
- **คู่เทียบ** = สถานพยาบาลประเภทเดียวกัน เตียงครึ่งเท่าถึงสองเท่า ในระยะตรง 5 กม. (ไม่มีเตียง: ประเภทเดียวกันใน 2 กม.) เรียงใกล้ก่อน เป็นรายชื่อเริ่มต้นสำหรับเทียบ ไม่ใช่ชุดคู่แข่งหรือเครือข่ายส่งต่อที่ยืนยันแล้ว
- **ชื่อตามทะเบียน** = ชื่อเต็มที่ทะเบียนใช้ แสดงใต้ชื่อเมื่อต่างกัน (เช่นโรงพยาบาลเอกชนที่ทะเบียนต่อท้ายประเภทใบอนุญาต “โรงพยาบาลทั่วไปขนาดใหญ่”) ค้นด้วยชื่อใดก็เจอ
- **อาคาร** = อาคารบนแผนที่ (CityMETER Building V4 หรือ OpenStreetMap ตามพื้นที่) ความสูง “สูงราว” เป็นค่าประมาณของชุดข้อมูล ไม่ใช่ผลรังวัด “สถานพยาบาลในอาคารนี้” = หมุดอยู่ในขอบอาคาร
- **ทั้งโรงพยาบาล N อาคาร** = อาคารบนแผนที่ที่อยู่ในกรอบพื้นที่ของโรงพยาบาลใน OpenStreetMap ที่ Claude ตรวจอัตโนมัติตามกฎชื่อ หมุด และกิจการอื่นในกรอบ ยังไม่ได้เทียบผังโรงพยาบาลหรือภาพถ่ายดาวเทียม (353 แห่ง ตรวจ 13 พ.ย. 2569 จากข้อมูล OpenStreetMap ถึง 12 พ.ย. 2569 หน้าเว็บอ่าน “กรอบ OpenStreetMap (ตรวจอัตโนมัติ)”) ข้อมูล OpenStreetMap © OpenStreetMap contributors ภายใต้ ODbL 1.0 กดโรงพยาบาลแล้วแผนที่แสดงและจัดภาพทุกอาคารของไซต์พร้อมกัน ไซต์เป็นการจัดกลุ่มอาคารเพื่อดูบนแผนที่ ไม่ใช่ขอบเขตที่ดิน เนื้อที่ หรือกรรมสิทธิ์ และไม่เผยแพร่กรอบพื้นที่
- **อาคารใกล้หมุด** = เมื่อหมุดไม่อยู่ในขอบอาคารใด มุมมองอาคาร 3 มิติเปิดที่อาคารบนแผนที่ที่ใกล้หมุดที่สุดภายใน 300 ม. (ไม่มีก็ขยายเป็น 800 ม.) โดยมีหมุดอยู่ในภาพด้วย เป็นการเลือกมุมกล้องเท่านั้น ไม่ได้ยืนยันว่าสถานพยาบาลอยู่ในอาคารนั้น
- **สถานีที่กำลังสร้าง** = โครงการ ยังไม่ใช่บริการ

## 1. Sources

| Input | What it is | Published here? |
|---|---|---|
| Research master | Google Sheets “CityMETER Hospital Thailand — Research Master 2026-10-31” (registry id `research.TH.hospital`, internal; Drive modified 2026-11-01T04:46:33Z). Tabs read: `02_FACILITIES` (the rows), `99_SOURCE_OBSERVATIONS` (register district codes and level labels only), `08_ACCREDITATION` (JCI), `11_PRICE_BASKET`, `13_SERVICE_PROFILE`, `15_SERVICE_FRAMEWORK`, `10_SOURCES`, `01_BRANDS`, `03_AREA_SUMMARY` (province reconciliation), `12_IDENTITY_LINKS` | No. The workbook is larger than a Drive export allows, so each tab was read cell by cell from the sheet's HTML view in the owner's browser (`scripts/export-sheet-tabs.js`); only each tab's SHA-256 (rows as canonical JSON, `meta.tabs`) and the derived columns are published |
| CityMETER production base info | `https://landometer.com/api/v2/citymeter-v3/base/info/lv0` and `…/lv1/{uuid}` (77 provinces, 928 districts, production codes, Thai names, areaSqm), fetched by `scripts/fetch-base.py` | Receipts only (`data/boundary-receipts.json`: url, status, bytes, sha256, retrievedAt for 78 responses) |
| English district names | OpenGISData-Thailand `districts.geojson` @ `fafcea1` (CC BY 4.0, DOPA-credited; SHA-256 in `data/area-index.json → metadata.englishNames`), joined by production district code; read on the English page and in search, never as a boundary | Yes (the names, in `data/area-index.json`) |
| CityMETER production Hospital points | `POST https://landometer.com/api/v2/citymeter-v3/hospital/overlayMvt/14/{x}/{y}?inTileType=DISTRICT&inTileId={uuid}`, layer `layer-hospital-detail` (name, main_code, type_code, role_group, is_cup, is_referral), one request per district (928), fetched 2026-11-05 by `scripts/fetch-points.py` | The 12,516 points (6 decimals) and NHSO role of the production rows; the receipts' SHA-256 (`meta.points.receiptsSha256`) |
| District outlines | Display geometry per province (`data/frames/{CODE}.json`) and province frames (`data/provinces.geojson`), copied unchanged from CityMETER · Hotel 0.3.6 (built by `scripts/build-boundaries.py` from production base info); receipts re-fetched 2026-11-05 (same SHA-256) | Yes |
| CityMETER · Transit | `montri-th/transit` `data/transit.json`, commit `5f5232d` and SHA-256 in `meta.context.rail` (release `transit-data-2026-10-31-r1`, as of 2026-10-31): 145 operating and 81 under-construction stations | Station id, name, line labels, status and reference point |
| Building units | `data/building-units/` copied from CityMETER · Hotel 0.3.6: per อปท./เขต holding a hotel, CityMETER Building V4 or OpenStreetMap (§7b) | Yes |
| Social Security main hospitals | The Social Security Office's “รายชื่อสถานพยาบาลประกันสังคม ประจำปี 2569 แยกตามจังหวัด” (announced 23 Dec 2568 BE, SHA-256 in `data/sso-network.json → meta.list`) and its list of private hospitals insured persons can change to or choose, as of 1 Nov 2569 BE (`meta.capacity`), entered row by row into the research master's tab `23_SSO_NETWORK_2569` and reviewed (§7d) | The facility key, the tab's row id, the Office's 7-digit code of a private hospital, the number its list prints (or full) and the asterisk; not the tab, its match evidence or its notes |

The rows' own sources are those the sheet lists (`10_SOURCES`, 1,824 sources): the CityMETER production Hospital dataset
(12,516 rows, legacy facility types T3–T8), the MOPH health-facility register HCODE (29,312 rows production does not
represent by code), the HA Thailand snapshot of 31 Aug 2026 and its public directory (31 Oct 2026), the JCI directory
(31 Oct 2026), the DIT hospital price pages (31 Oct 2026), the NHSO service-network register, and providers' own pages.

## 2. One row, two measures

**One row = one row of `02_FACILITIES`**: a source identity the owner approved into the dataset on 31 Oct 2026 — a
production record (`CMH-*`, 12,516) or an HCODE register record (`HCODE-*`, 29,312). As the sheet defines it: one source
code, not a field-verified census of unique operating facilities. Nothing is merged, split, moved or re-labelled; the five
code successions of `12_IDENTITY_LINKS` keep both records, as the sheet does. 31 rows carry a cancelled HCODE code (shown
as “ยกเลิกรหัสในทะเบียน”).

| Measure | Column | Meaning | Snapshot |
|---|---|---|---|
| เตียง (default) | `cols.beds` (−1 = unknown) | `official_reported_beds_text`: the beds in use HCODE reports. A number is the reported count; 0 is a reported 0; blank is unknown | 186,453 beds · 1,597 rows with beds · 23,778 reported 0 · 16,453 unknown |
| แห่ง | 1 per row | Records | 41,828 rows · 928 districts · 77 provinces |

`js/model.js#rowValue`: a row adds its beds (unknown or 0 adds 0) or 1. A district whose records all have unknown beds is
`no_data` (hatch) under beds, never a measured 0; a district whose records report 0 beds is a measured 0.

**Facility groups** (`groups`, from `official_facility_type` of the sheet): โรงพยาบาลศูนย์และทั่วไป 148 · โรงพยาบาลเอกชน
503 · โรงพยาบาลชุมชน 757 · โรงพยาบาลรัฐนอกสังกัดสาธารณสุข 201 · โรงพยาบาลส่งเสริมสุขภาพตำบล 5,378 ·
ศูนย์บริการสาธารณสุขและหน่วยปฐมภูมิ 5,977 · คลินิกเอกชน 28,859 · ไม่ระบุประเภท 5. The register's own type stays in the
source details (`rawTypes`). **Affiliations** (`official_affiliation`): กระทรวงสาธารณสุข 6,980 (118,485 beds) · ท้องถิ่นและ
กรุงเทพมหานคร 4,978 (3,040) · หน่วยงานรัฐอื่น 503 (22,052) · เอกชน 29,362 (42,876) · ไม่ระบุ 5. **Bed bands** (beds > 0):
< 30 · 30–89 · 90–199 · 200–499 · 500+.

## 2a. Names

`name_th` as the sheet writes it, except a private hospital's licence class appended to its name by the licence register
(“โรงพยาบาลบางมดโรงพยาบาลทั่วไปขนาดใหญ่”): the name reads without it (`scripts/build-data.py#display_name`, 77 rows) and
the full form is the register name (`nameOff`, “ชื่อตามทะเบียน”, shown under the heading and searched). Map labels use the
everyday abbreviations of the type words (โรงพยาบาล → รพ., โรงพยาบาลส่งเสริมสุขภาพตำบล → รพ.สต., ศูนย์บริการสาธารณสุข →
ศบส., ศูนย์สุขภาพชุมชน → ศสม.); the full name stays the accessible name.

## 3. District membership (build time, never re-assigned on screen)

Every row is matched to a CityMETER production district at build time (`row.admin`, the first that applies):

| Method | Rule | Rows |
|---|---|---|
| `name` | the row's own district name (HCODE when the code matched, else production) is a production district of its province | 41,828 |
| `code` | the row's HCODE district code is a production district of its province | 0 |
| `point` | the production point lies in a production district of the row's province | 0 |
| `province` / `conflict` / `none` | province only / point in another province / no province | 0 |

The production point is never used to move a row: 160 production points lie in another district than the row's
registered one and 48 in another province (`meta.checks`, reported for the research team); membership stays the row's
registered district. Province totals reconcile with `03_AREA_SUMMARY` at build time.

## 4. Points

Production's own points (`layer-hospital-detail`, joined by `main_code` = `citymeter_main_code`), 6 decimals, one symbol
per row, never clustered. HCODE rows carry no point in the sheet and get none: they count in their district and lists,
never as a pin. 98.6% of the beds (183,851 of 186,453) belong to rows with a point.

**Review of 2026-12-26 (0.8.11).** `scripts/apply-points.py` reads `scripts/point-review.json` and writes the result to
`meta.points.review`:

- โรงพยาบาลรามาธิบดีจักรีนฤบดินทร์ (CMH-41373) stood on Ramathibodi's Bangkok campus, 36.7 km from its own campus in Bang Phli. It
  takes the point the research master accepted (tab 22_LOCATION_CORRECTIONS, checked 13 November 2026); no operating or
  building station is within 2 km of it, so its rail fields are empty.
- A production point more than 2 km outside the province of the facility's own register row contradicts the register
  (20 facilities: 2.4 to 145.6 km outside). Neither side is confirmed, so the facility keeps its place in every count and
  list, by its register district, and gets no pin; its page says how far outside the point on file stands. Points up to
  2 km outside stay: the published outlines are simplified, and facilities stand on both sides of a border road.

## 5. Context from the same registry (straight lines, build time)

- **Rail** (CityMETER · Transit): the nearest operating station and the nearest station under construction within
  2,000 m of the production point (`cols.rail`, `railM`, `rail2`, `rail2M`). The station panel lists rows with a point
  within 500 m of the station's reference point.
- **NHSO role** (production): CUP first, else primary, else referral-only, else not found in the open network
  (`view_hospital_role_group` of production, open rows of NHSO's mastercupuc FY2568 Q3).

Never: travel time, catchment, population ratios, market share or a referral network.

## 6. What the page computes

- **First Aha** (`js/area-insight.js`): the leading province = the province with the most of the measure among rows
  placed at district level; up to three of its districts with the most of it, never cutting through a tie and never
  every district that holds the measure; share = Σ focus ÷ the province's whole total in the selection. Rail comparison:
  share of the measure within 500 m of an operating station among the focus rows with a point vs the rest of the
  province's placed rows with a point. Outside finding: the district(s) with the most of the measure outside that
  province. Snapshot (beds): Bangkok · ราชเทวี 5,891 · บางกอกน้อย 2,863 · ปทุมวัน 2,230 = 10,984 / 34,030 (32%); rail 38%
  (4,198/10,983) vs 37% (8,285/22,424); outside: เมืองเชียงใหม่ 4,113. Snapshot (records): Bangkok · บางกะปิ 150 ·
  จตุจักร 148 = 298 / 3,439 (9%; the third district is tied); outside: หาดใหญ่ 460 — more than any เขต.
- **A selection without beds** (primary care, clinics): the Aha shows its records and offers the record measure
  (“นับเป็นแห่ง”); the map shows measured zeros.
- **Station panel** (`buildStationProfile`): rows with a point within 500 m (a row near two stations is listed at both).
  **Station ranking** (`stationsOf`): each row counted once, at its nearest operating station.
- **Comparison set** (`compsetOf`): rows with a point of the same group within 5,000 m whose reported beds are within
  ½–2× the facility's own (both above 0) — or, for a facility without beds, of the same group within 2,000 m — nearest
  first, up to 10; plus every row with a point within the same radius. Reads every row of the dataset, so it does not
  move with the filters. A screening aid, not a competitive or referral set.
- **Lab basket level**: nearest-rank quintiles (P20/P40/P60/P80 = ฿1,470 · ฿2,026 · ฿2,570 · ฿3,598.69) of the basket
  sum over the 262 facilities with all six items; equal sums share a level (`meta.basket`). Shown per facility only.

## 6s. Subdistricts (แขวง/ตำบล)

A district opens into its subdistricts: `at=BKK/S/103902`. The codes, the names and the outlines are those CityMETER · Administrative Area publishes (`../administrativearea/data/subdistricts/<CODE>.json`, format `citymeter-subdistricts/1`), read by relative URL one province at a time and never copied here. They are frames for navigation and counting, not an official boundary certificate.

- **Where a record stands.** A record stands where its own point stands; one whose point lies in another district than the one it is counted in stays with its district. Nothing is placed by the name of a place or by an address, and no record is moved to another district.
- **This release.** 1,503 of 1,597 facilities with recorded beds stand in a subdistrict (94.1%). The others: 77 have no usable point; 2 lie outside every outline of their province; 15 have a point in another district than the one they are counted in.
- **The sum.** The subdistricts of a district plus “ไม่ระบุแขวง/ตำบล” are the figure the page shows for the district, in each measure the level opens for (`tests/sublevel.test.js`).
- **Not known is not zero.** A subdistrict without a record reads as none only when every record of the district has a place; otherwise it is hatched, because one of them may stand there. Records whose value nobody recorded add nothing and are named apart.
- **Measures.** It opens by beds: nearly every facility that reports beds has a point. By facilities the page stays at districts, because the private clinics of the national register carry neither a point nor a subdistrict code (12,325 of 41,828 facilities could be placed, 29.5%).
- **Colours and figures.** The page's own scale over the subdistricts of the open district (`js/sublevel.js` gives `buildAreaModel` and the district panel an index of subdistricts). No figure per square kilometre.

## 7. Colour and categorical rules

- Beds → Location Intelligence Profile for LDS 0.9.7 `li.supply` (capacity at hand); records → LDS 0.9.7 `count`. All 41
  samples by rank among the measured nonzero values being read (owner standing rule always use all 41 LDS colour samples), the same HEX on both themes; EVID-05 treatments from the base `dataState`. `npm run check:lds -- --lds
  <base> --li <profile>` compares every shipped value with both source files.
- Facility groups bind by stable id to `landometer-series-10-v8` with the series shape cue (`js/cues.js#GROUP_SERIES`):
  regional 1 circle · private 2 square · community 3 triangle · public_other 4 diamond · center 7 hexagon · clinic 8 ring ·
  other 9 dash · subdistrict 10 plus (no series 6 / star: it would read as a rating).
- Symbol size: the symbol's area grows with the reported beds — radius = k(zoom) · √(beds ÷ 100), beds capped at 1,500,
  never below 3 px (`js/model.js#pinRadius`, `PIN_SCALE`); a reported 0 sits at the floor; unknown beds: the same shape as
  an open outline at the 10-bed size. Quiet context dots: grey, about half size, at most 6 px.
- Ordinal bars (bed bands, stations, affiliations) use one neutral foundation fill; the lab basket level is a five-step
  meter in text colours, never a colour scale.

## 7a. Names near the middle of the view and the hover card

From zoom 12.5, focus rows in the central ellipse compete for a short label (group cue, short name, bed pictogram with
beds when > 0), ranked by `row.importance` (the beds percentile + a step for published accreditation + a step for beds > 0;
ranking only, never shown), at most 9 on desktop and 5 on a phone. Hover or focus opens a card of icon chips: type, beds,
affiliation, level, accreditation.

## 7b. Buildings per area and the building view

Carried over from CityMETER · Hotel 0.3.6 unchanged: CityMETER Building V4 in each อปท. (Bangkok: เขต) where it holds at
least 1.15 × the OpenStreetMap buildings, else OpenStreetMap; OSM buildings mapped in parts are kept; CityMETER heights
are model estimates. **The units of this release are Hotel's** (อปท./เขต holding a hotel with a point): a facility
elsewhere stands among OpenStreetMap buildings. Choosing a facility with a point opens a two-point perspective of a 3D
building — the drawn building whose outline holds the pin, else the drawn building nearest the pin within 300 m (800 m
when nothing is drawn within 300 m), framed with the pin and labelled “อาคารใกล้หมุด”. At hilly sites the buildings stand
on the terrain (SRTM 30 m via Terrain Tiles on AWS, 3D ground × 1.5).

## 7c. Campus sites (0.5.2)

Owner request 2026-11-13 09:27: review Hospital; apply the Hotel boundary method to include every building in each hospital complex; republish — as CityMETER · Hotel's stay sites (Hotel 0.3.6–0.3.10) and
their automatic source `osm_polygon_auto`. To building the OpenStreetMap side of the helper the owner answered build the OpenStreetMap component and include full coverage; to adding the tab to the research master, approved a new research master tab.

- **Boundary (research, in the sheet)**: an OpenStreetMap area of the hospital's own, read from Geofabrik's Thailand extract
  with OSM data to 2026-11-12 21:23 UTC (`thailand-latest.osm.pbf`, 330,174,243 bytes, MD5
  1f22af06d8dd432dcc9ef8ba357ba4d8, downloaded 2026-11-13): 1,397 ways and relations tagged `amenity`
  hospital/clinic/doctors, `healthcare` hospital/clinic/centre/doctor or `landuse=hospital`, paired with the 12,516 facility
  points. Every pin counts as a pin inside an area; only hospitals (regional · private · community · public_other ·
  subdistrict, 6,902 with a point) may take a site.
- **Match** (skill `osm-area-site-join`, its rules read for hospitals): an area is the hospital's own when it holds the
  hospital's pin and no other pin, carries its name and is 1,000–1,000,000 m² (250 m² for a sub-district hospital). Names
  compare without facility-type and licence-class words (โรงพยาบาล, รพ.สต., สถานีอนามัย, ทั่วไปขนาดใหญ่ …, and the misspellings of
  โรงพยาบาล the OSM names carry), tone marks, and ฏ for ฎ; one letter apart counts (เสริมงาม / เสิมงาม); a name followed by the
  institution it belongs to counts (โรงพยาบาลรามาธิบดี / … มหาวิทยาลัยมหิดล); two different numbers mean another branch (พญาไท 1
  / พญาไท 2), a number in one name only leaves the pair to a person. Several pins in one area: the best-named hospital takes
  it when the other pins are clinics, health centres or unclassified records, never when another hospital's pin is inside
  (Bangkok Hospital, Pat Rangsit, Lanna, Sikarin, Srinagarind, Ramathibodi, Suan Saranrom: held). Review rules, simpler
  than Hotel 0.3.10's (no romanisation): one name begins or ends the other and the pin is the only one inside (an area
  named as an old site, เก่า, is held); an English-only or unnamed health area holds only this pin; the pin stands up to
  60 m outside an area with the hospital's name that holds no pin. Claude read the pairs the review rules accepted and
  held two whose area names another village (Ban Pafang Hospital for ภูกามยาว, Ban Bo Thong Hospital for ทองแสนขัน). Result:
  426 own areas (the hospital's name 287, best of several pins 18, review rules 121), 37 left for a person, 15 named for
  another place, 39 building outlines, 6,385 hospitals with no area.
- **Buildings**: the drawn buildings whose interior point stands in the area (`scripts/site-candidates.mjs candidates`,
  then `row --site`): CityMETER Building V4 where the map draws it, else the OpenStreetMap building outlines of the same
  extract (`--osm-buildings`; the map draws OpenStreetMap buildings there). Cut by rule: a building OpenStreetMap marks as
  another place or use — lodging, worship, police, fire, town hall, bus station, prison or a school, college or
  university named for another place; fuel in a building under 1,000 m²; a religious or education building tag; residential
  land named for another place, education or religious land and another health facility's area lying inside the frame —
  and a building mostly outside the area; added: a building mostly inside it. Staff and patients' housing, wards and
  buildings whose name says they are the hospital's part stay. Fewer than two buildings: no site (31 areas hold one, 40
  none). A site building may stand up to 1,100 m from the pin (Hotel: 600 m; 15 campuses reach 580–1,072 m; โรงพยาบาลพระศรี
  มหาโพธิ์ is wider and has no site).
- **Confidence (in the notes)**: high for an area named for the hospital, medium for a review rule (low for an English-only
  or unnamed area); one step down when the pin stands more than 60 m from every site building or the area is more than
  5,000 m² per reported bed (median of the 310 sites with reported beds: 227 m²); below low, held (โรงพยาบาลวัฒนานคร, 9,433
  m² per bed).
- **Result** (`49_SITE_BOUNDARY_CHECK`, checked 2026-11-13, `boundary_source = osm_polygon_auto`): 353 hospitals, 10,735
  buildings — regional & general 75, private 67, community 114, other public 55, sub-district health-promoting 42;
  CityMETER Building V4 322, OpenStreetMap 31; confidence high 260, medium 60, low 33. The rules cut 56 buildings as another
  use and 24 mostly outside and added 17. E.g. Maharaj Nakorn Chiang Mai 247 buildings, Buddhachinaraj 129, Phra Nakhon Si
  Ayutthaya 110 (OpenStreetMap buildings), Chulalongkorn 73, Siriraj 61, Krabi 57, Bumrungrad 7. The tab was added to the
  research master on 2026-11-13, pasted in nine blocks and exported as CSV: 6,001 cells read back unchanged and every row's
  points stand in drawn buildings (`site-candidates.mjs check`). One row listed two pieces of one building with the same
  outline (CityMETER Building V4 stacks two heights on it): the helper now keeps one point per building, and the row was
  corrected and read back again.
- **Published** (`data.siteGroups`, `meta.siteGroups`): per site the interior points of its buildings
  (`buildings_in_boundary`), the count, the check date, the source code and the OSM element as the reference page. The
  boundary, the notes, the main-building note and the checker stay in the sheet (`meta.excludedFields`). The tab is read
  through `--sites` (its CSV export, SHA-256 in `meta.siteGroups.file`); a site never re-dates the facility records
  (`meta.checkedOn` stays the research master's check).
- **On the map** (`js/shell/building-join.js#buildingsAtPoints`, `js/app.js#focusTarget`): opening the hospital highlights,
  x-rays and frames every drawn building whose outline holds one of the points; a point no drawn outline holds is left
  out, never snapped to a neighbour. The massing square round the pin grows to hold the site. The panel reads “ทั้งโรงพยาบาล
  N อาคาร” (N = the sheet's count), the source details a “ไซต์” row (count · source · หน้าอ้างอิง · © OpenStreetMap
  contributors · date) and the provenance line “ไซต์ กรอบ OpenStreetMap (ตรวจอัตโนมัติ) <date>”.
- **Licence**: OpenStreetMap data is © OpenStreetMap contributors under ODbL 1.0; the points of a site are derived from an
  OSM area (`meta.siteGroups.credits`; the “ไซต์” row links the credit to https://www.openstreetmap.org/copyright and the
  map attribution names OpenStreetMap). The areas themselves stay in the sheet. Before the sites are used outside the demo,
  the ODbL terms for a derived database go to legal review.

## 7d. Social Security main hospitals (0.5.16)

At the owner's request, the facilities the Social Security Office names as main hospitals (สถานพยาบาลหลัก) for 2569 BE
are marked, in this demo and in every page that carries it.

- **Input**: the research master's tab `23_SSO_NETWORK_2569`, one row per hospital of the Office's list by province
  (273 rows, 77 provinces; Bangkok printed in two groups, 22 government and 28 private), with its page, the list's
  affiliation tag and asterisk, and for the 99 private hospitals the Office's 7-digit code and the number of insured
  persons its list of 1 Nov 2569 BE prints (98 numbers, one “เต็ม”; 3,804,381 persons in all). Each row carries the
  candidate facility of this dataset and the evidence of the match. Read back on 2026-12-13 as displayed (rows as
  canonical JSON, SHA-256 `meta.research.rowsSha256`) and reduced to one line per hospital (`meta.research.crosswalkSha256`).
- **Review** (2026-12-13, every row): the key is a row of `data/hospitals.json` (273/273, no key twice), the row's province
  is the province the list prints it under (273/273) and its affiliation agrees with the list's public/private group
  (273/273); the five names that read least alike were checked against the register name (`nameOff`); every row with a
  capacity is a private hospital. The rows per province were compared with the list itself for nine provinces on its
  page 3 (all equal); the other provinces rest on the tab's own row numbers. One row was ambiguous: the list's
  จุฬารัตน์ 3 อินเตอร์ (Samut Prakan) is joined to the register's active code `HCODE-HA0000008`, which has no pin; production's
  `CMH-11771` carries a pin under a code the register has cancelled (§9).
- **Build**: `scripts/build-sso.py` checks every line again (key, province, code and capacity agree) and writes
  `data/sso-network.json` (`citymeter-hospital-sso/1`): `meta` (the two lists with their URLs and SHA-256, the tab, the
  counts, the footnote and the meaning in Thai and English) and `rows[facility key] = [rowId, code7, capacity,
  capacityState, network]`. The join is by key only, never by name. 268 of the 273 have a pin; the other 5 count in
  their district and lists like every register row.
- **Page**: an optional file (`PARTIAL`: without it the filter and the chips stay away). The filter “ประกันสังคม” (`f.sso=2569`)
  keeps the listed facilities; a listed facility reads the chip “ประกันสังคม 2569”, which opens every facility of the list,
  a “ประกันสังคม” row in its source details (main hospital of the year · network · what the private list prints with its
  date · both lists) and “ประกันสังคม” in its provenance line. A facility without the mark reads as before: nothing on
  screen says it refuses insured persons (วิธีนับ, above).
- **Next year**: the 2570 BE list goes into the next free tab of the research master the same way, is reviewed the same
  way and replaces this file; the year in the filter follows the file.

## 7e. People aged 60 and over in the area (0.6.0, time-series plan TS-28)

- **What it counts:** people in the civil register by month — not patients, visits, beds or demand. The files are CityMETER · Administrative Area's shared population set (`data/trend/population-pack/` in montri-th/administrativearea, built from CityMETER production's civil-register figures; its `DATA_METHOD.md` §16 says how): one pack per province holding five measures (since citymeter-shell 0.7.4 and the time-series plan's OD-T33 ข; one file per measure before), each measure each holding the country, the province and its districts (`TH.*` holds the country alone), January 2013 to the latest month. This demo reads them by URL, relative to the page (`../administrativearea/data/trend/population-pack/<CODE>.json`, one request for the measures `population-age-60-plus`, `population-age-15-59` and `population-age-0-14`), on the CityMETER Pages site, on GitHub Pages and on any site that carries this demo with Administrative Area; it never calls production and never copies the files into `data/`.
- **On screen:** the overview (the country, or the province of the filter) and a district end with “บริบทพื้นที่: คนอายุ 60 ปีขึ้นไป” — the shared module's question, sentence (the latest 12 months against the 12 before, each the average of a level), chart against the area above (district → province → country), badge, table behind “ดูเป็นตาราง” and range chips — and one sentence with the share: people aged 60 and over ÷ the people with an age in the register (0–14 + 15–59 + 60+, the three groups add up to them), in the latest month all three groups measure and in the same month a year earlier, the change in percentage points. The facility filters do not change it: the files count people, not facilities. The source joins the view's one provenance line (“คนตามอายุ: ทะเบียนราษฎร (CityMETER production) ผ่าน CityMETER Administrative Area อ่าน <date>”).
- **Missing is never 0:** a month the source lacks for a province is `no_data`, a month counted short is `suppressed` (the country too that month), and a month any of the three groups does not measure has no share. A place without a measured month shows no section. A file that does not load is said once (`PARTIAL.trend`) and the views go on without the section. A site that publishes only some of the demos, without Administrative Area's files, answers 404: there the section is not offered and nothing is said, as nothing of that site is missing.
- **Never:** call a figure patients, demand, a catchment, beds per person or the population a hospital serves; add the 60+ of districts into a figure of their own (the file has the province); compare the share with a facility count or rank areas by it.

## 7f. Patients by fiscal year (0.7.0, at the owner's request)

What the section counts: outpatient visits and inpatient cases each facility reported for the Thai fiscal years
2565–2568 (October to September), as CityMETER production holds them. Production gathered them from the Ministry of
Public Health's GIS Health pages; whether they may be reused has not been confirmed, and the page says where they come
from on its provenance line.

- Read: `scripts/build-trend.py --fetch` asks production for each production facility of `data/hospitals.json` once
  (read-only), and `data/trend/services-receipts.json` keeps how many were asked and answered, the counts below and one
  SHA-256 over every answer. The production address is not written in this repository.
- A facility's own bars (`data/trend/opd-visits-facilities.json`, `ipd-cases-facilities.json`): every year it has; a
  year without a figure is no data, never zero. Its address is `<province>/D/<district>/H/<main code>`.
- An area's line (`data/trend/opd-visits.json`, `ipd-cases.json`): the sum of the facilities in the area with a figure
  in all four years, against the area above it; a sentence under the line says how many facilities that is, of how many
  have a figure in at least one year. The reason: the facilities that report changed sharply in 2567 (production:
  1,055 with outpatient figures in 2566, 5,600 in 2567), so a total of whoever reported would jump for a reason that is
  not care. These lines describe the facilities production carries, not the country's whole service.
- The patient series starts in fiscal year 2565 and covers outpatient visits and inpatient cases. Workforce trends come from the survey described in §7g.

## 7g. How the area has changed (0.8.0, at the owner's request)

- The country, province and district panels read CityMETER Administrative Area's shared context files by relative URL
  under `../administrativearea/data/trend/`. The population view reads the place itself by month and shares its
  population pack with the existing 60+ section. Annual measures on a district panel show labelled province figures.
  The latest workforce totals use the district entry when available and otherwise show labelled province figures.
  The facility filters do not change these area figures.
- Doctors and Nurses read `health-doctors.json` and `health-nurses.json` for calendar years 2558–2567 BE (2015–2024),
  with a national series and province series. The Office of the Permanent Secretary, Ministry of Public Health counts
  people at service units that responded to the health-resource survey. The chart states that coverage below the line.
  Counts can change with the number of responding units. They describe the survey coverage and cannot establish
  how many registered clinicians work in an area, the staffing at a given facility, or access to care.
- In 2562 BE (2019), only five provinces have reported counts in the shared files. The other province-year cells are
  `no_data`, not zero, and the line leaves a gap. From 2565 BE (2022), the source also counts technical nurses.
  The nurse chart uses separate definition segments and leaves the two lines unjoined at that year.
- The optional `health-latest.json` totals the latest report available at each facility. Doctors are shown as full-time
  and part-time, with possible duplicate doctors across facilities. Technical nurses have their own coverage count,
  which counts facilities whose report displays that row. That count must be positive and the nurse count must be
  available to show the technical-nurse figure. Each view gives the range of report months across the area. Report dates
  differ by facility, so the total cannot be compared as a single year in the annual chart. A missing count reads
  “No data”. If the file or area entry is unavailable, the annual chart remains available on its own.
- Each view has its own unit, range controls, table and source. If a selected file is unavailable, the panel gives a
  status for that view and keeps the switch available.

## 8. Not published

Addresses, licence codes, phone numbers, operator groups, researcher notes, review and data-gap codes, identity and
operation evidence states, matching rules, raw source records (`99_SOURCE_OBSERVATIONS`), the review queue and data-gap
tabs, the internal sheet, its tabs as read, private Drive/Sheet URLs, of `49_SITE_BOUNDARY_CHECK` the boundary,
the notes, the main-building note and the checker, and of `23_SSO_NETWORK_2569` the names as the list prints them, the
match evidence, the other candidates and the notes (`meta.excludedFields` of each data file). Source links are public
https pages; production rows link to the same district on CityMETER production (`?d=hospital`), never to its API.

## 9. Research follow-ups (reported, not patched in `data/`)

- 160 production points in another district than the row's registered one, 48 in another province, 1 HCODE district
  code that disagrees with its name (`meta.checks`).
- 29,312 HCODE records (mostly clinics) have no point; pins for them need a public, checkable source.
- The 42 brand/service families of `01_BRANDS` are not linked to facilities in the sheet; no family is inferred from a
  name (an affiliation filter stands in for it).
- `data/building-units/` is Hotel's; rebuilding the units round the facility points needs the OpenStreetMap counts of
  each unit (`scripts/build-building-units.py`).
- Campus sites to review (0.5.2, as Hotel 0.3.10: the less certain sites go to the owner after the release): 93 automatic
  sites graded medium (60) or low (33); 37 areas left for a person and 15 named for another place, among them the
  campuses that hold several hospitals (Bangkok Hospital, Pat Rangsit, Lanna, Sikarin) and the university campuses that
  hold another hospital's pin (Srinagarind, Ramathibodi); 40 own areas with no drawn building inside; โรงพยาบาลพระศรีมหาโพธิ์
  wider than 1,100 m. A layout check turns a row into `osm_polygon+site_layout`.
- 20 production points stand more than 2 km outside the province of the facility's own register row (§4): which of the two is
  right is open for each; the page draws no pin until the research sheet names the accepted point.
- One HA directory category reads as published (“HA Accreditation2”, 1 row) until the sheet names its stage.
- Social Security 2569 (§7d): จุฬารัตน์ 3 อินเตอร์ is marked on the register's active code `HCODE-HA0000008` (no pin); production's
  `CMH-11771` has the pin under a cancelled code. Which record the map should mark is open.

## 10. Rebuild

```sh
python3 -I scripts/fetch-base.py --out $BUILD/api
python3 -I scripts/fetch-points.py --api $BUILD/api --out $BUILD/points
python3 -I scripts/build-receipts.py --api $BUILD/api --out .
# tabs: scripts/export-sheet-tabs.js in the owner's browser on the sheet's HTML view → $BUILD/tabs/<tab>.json
python3 -I scripts/build-data.py --tabs $BUILD/tabs --api $BUILD/api --points $BUILD/points \
    --index data/area-index.json --transit <montri-th/transit checkout> --out .
# campus sites: the CSV export of the live 49_SITE_BOUNDARY_CHECK tab (or --sites <CSV> on build-data.py)
python3 -I scripts/apply-sites.py --sites <49_SITE_BOUNDARY_CHECK.csv>
# reviewed points (§4): scripts/point-review.json holds the corrections and the rule; a second run changes nothing
python3 -I scripts/apply-points.py
# Social Security main hospitals: the 23_SSO_NETWORK_2569 tab read back and reduced to one line per hospital (§7d)
python3 -I scripts/build-sso.py --crosswalk <reduced tab> --rows-sha256 <SHA-256 of the tab rows> --read-on <YYYY-MM-DD>
python3 scripts/build-pictogram-font.py <MaterialSymbolsRounded[FILL,GRAD,opsz,wght].ttf>
npm test
```

Changes to rows, links or names are made in the research sheet itself, then read again and rebuilt — never patched in
`data/`.

## Names, links, buildings and people round a point (release 0.8.13)

- **A name typed.** The list under the search box is made in the browser from the data of this page (`js/find.js`) and from the names of provinces, districts and subdistricts of CityMETER · Administrative Area (`data/market/names.json`). A name written another way, on the other keyboard layout or with a word one or two keys off is still found; a guess stands apart under its own heading. A press opens the view the name means, and nothing in the data changes.
- **The building of a pin.** While nothing is open, a close view colours the building each point stands in, else the nearest one within 25 m. Footprints are OpenStreetMap, or CityMETER Building V4 where the unit rules say so. It does not confirm that the place occupies that building. CityMETER’s buildings are waited for 2.5 seconds at most; until they come, or when the service does not answer, OpenStreetMap’s are drawn in their place.
- **People round a point.** About how many people live within a distance of a point comes from CityMETER · Resident: the registered people of November 2026, shared over the buildings that should be homes, in squares of about 180 m. It is an estimate, rounded to two figures. It says nothing about who passes by, who buys, or tenants and workers registered elsewhere.
- **Kept places.** A place kept with «เก็บ» stays in the reader's own browser; which place it is, is never sent.

## Counting the use of the page (release 0.8.14)

When the page is left, one line of numbers goes to citymeter.pages.dev itself: which page, its language, a small or a wide screen, opened from another page of the site, by a link or by itself, first time, again or often, the seconds it was on screen, and how many times something was opened, found by typing, shared, kept, compared or followed (`js/shell/tally.js` holds the whole list). There is no name of a place in it, no words typed, no address, no code for a reader or a device, and no cookie; nothing ties one line to another. The lines are kept for up to three months, and totals after that. A line under the answer says so and turns it off for that browser; a browser that asks not to be tracked is not counted, and neither is a copy of the page on another site.

## Where they gather, and what stands round them (release 0.8.15)

- **Neighbourhoods.** 41 places where 116 of this page's hospitals stand together, from `data/market/zones/hospital.json` of CityMETER · Administrative Area (its DATA_METHOD, section 28). They are drawn from the points of this page; the outline follows the buildings, about 11 m outside them, and is a draft: no administrative area, and no name of its own unless the registry of neighbourhoods has one. Standing near is an observation, not a cause.
- **What stands round them** (`why`): up to 900 places of this kind, each set against two businesses of another kind in the same district, like it inside or outside a shopping centre. Only what differs clearly is said, with the middle value of either side.
- **Where it is heading.** Registered people of the subdistrict (Department of Provincial Administration) since December 2018, and the middle of a projection to December 2030. Never the people who pass by, and no forecast of this kind of place.

## How the published page receives the register (release 0.8.16)

- **The whole country first.** Every record with what a view of the country needs: its name, its area, its figures, and its point rounded to two decimals of a degree (about 1 km). Counts, lists, searches and shared links read this file alone.
- **The rest by province.** The exact point and what only the record's own panel says (its sources and links) come when a reader opens a record, a province or a district, or moves the map close enough for a kilometre to be seen (zoom 9). A record opens on its exact point; subdistricts are counted on exact points.
- **Nothing is dropped.** The file in this repository is whole. Where the site is put together it is divided and proved to make the same register again; a part of another release is never mixed in.
