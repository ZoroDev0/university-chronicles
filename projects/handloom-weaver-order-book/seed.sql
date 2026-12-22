-- ============================================================================
-- CASE STUDY 13: Handloom Weaver Cooperative Order Book Database
-- File: seed.sql
-- Description: Realistic Seed Dataset covering all operational scenarios
-- Data Volume:
--   - 35 Members (Weavers)
--   - 18 Customers
--   - 10 Yarn Types
--   - 28 Orders
--   - 48 Order Items
--   - 46 Allocations
--   - 58 Yarn Issues
--   - 56 Fabric Receipts
--   - 46 Payments
-- ============================================================================

-- Clear existing data in reverse dependency order
TRUNCATE TABLE payments, fabric_receipts, yarn_issues, allocations, order_items, yarn_types, orders, customers, members RESTART IDENTITY CASCADE;

-- ----------------------------------------------------------------------------
-- 1. SEED MEMBERS (35 Weavers across traditional Indian handloom clusters)
-- ----------------------------------------------------------------------------
INSERT INTO members (member_code, full_name, phone, email, address, join_date, status, bank_account_no) VALUES
('MBR-001', 'Arjun Meher', '+91-9845012301', 'arjun.meher@sambalpurloom.in', 'Bargarh Weaver Colony, Bargarh, Odisha 768028', CURRENT_DATE - INTERVAL '1200 days', 'ACTIVE', 'SBIN00014238910'),
('MBR-002', 'Laxmi Priya Meher', '+91-9845012302', 'laxmi.meher@sambalpurloom.in', 'Bargarh Weaver Colony, Bargarh, Odisha 768028', CURRENT_DATE - INTERVAL '1150 days', 'ACTIVE', 'SBIN00014238911'),
('MBR-003', 'Padmanabh Das', '+91-9845012303', 'padmanabh.das@nuapatna.org', 'Tigiria Road, Nuapatna, Cuttack, Odisha 754035', CURRENT_DATE - INTERVAL '980 days', 'ACTIVE', 'PUNB01928001245'),
('MBR-004', 'Kalyani Sahoo', '+91-9845012304', 'kalyani.sahoo@nuapatna.org', 'Gopalpur Craft Ward, Jajpur, Odisha 755008', CURRENT_DATE - INTERVAL '900 days', 'ACTIVE', 'PUNB01928001246'),
('MBR-005', 'Venkat Ramanaiah', '+91-9440192305', 'venkat.ramanaiah@pochampally.co', 'Bhoodan Pochampally, Yadadri Bhuvanagiri, Telangana 508284', CURRENT_DATE - INTERVAL '850 days', 'ACTIVE', 'ANDB00004128901'),
('MBR-006', 'Saraswathi Chikka', '+91-9440192306', 'saraswathi.c@pochampally.co', 'Main Bazaar, Koyalagudem, Choutuppal, Telangana 508252', CURRENT_DATE - INTERVAL '820 days', 'ACTIVE', 'ANDB00004128902'),
('MBR-007', 'Gaddam Narayana', '+91-9440192307', 'gaddam.n@gadwalweavers.in', 'Weavers Street, Gadwal, Jogulamba Gadwal, Telangana 509125', CURRENT_DATE - INTERVAL '760 days', 'ACTIVE', 'ANDB00004128903'),
('MBR-008', 'Ramesh Devangan', '+91-9755012308', 'ramesh.chanderi@mpcrafts.org', 'Pranpur Handloom Cluster, Chanderi, Ashoknagar, MP 473446', CURRENT_DATE - INTERVAL '730 days', 'ACTIVE', 'CBIN02819003310'),
('MBR-009', 'Munna Lal Koli', '+91-9755012309', 'munnalal.koli@mpcrafts.org', 'Fort Ward, Chanderi, Ashoknagar, MP 473446', CURRENT_DATE - INTERVAL '700 days', 'ACTIVE', 'CBIN02819003311'),
('MBR-010', 'Anand Ansari', '+91-9415012310', 'anand.ansari@banarascraft.com', 'Madanpura Weavers Lane, Varanasi, UP 221001', CURRENT_DATE - INTERVAL '650 days', 'ACTIVE', 'BARB0VARANA451'),
('MBR-011', 'Tahir Hussain', '+91-9415012311', 'tahir.hussain@banarascraft.com', 'Peeli Kothi, Sarai Mohana, Varanasi, UP 221007', CURRENT_DATE - INTERVAL '620 days', 'ACTIVE', 'BARB0VARANA452'),
('MBR-012', 'Muthukumar Swami', '+91-9443012312', 'muthukumar.s@kancheesilk.tn', 'Pillayar Palayam, Kanchipuram, Tamil Nadu 631501', CURRENT_DATE - INTERVAL '600 days', 'ACTIVE', 'IOBA0001029384'),
('MBR-013', 'Devaki Ammal', '+91-9443012313', 'devaki.ammal@kancheesilk.tn', 'Nellukara Street, Kanchipuram, Tamil Nadu 631502', CURRENT_DATE - INTERVAL '580 days', 'ACTIVE', 'IOBA0001029385'),
('MBR-014', 'Shanmugam Pillai', '+91-9443012314', 'shanmugam.p@bhavanicarpet.tn', 'Cauvery Street, Bhavani, Erode, Tamil Nadu 638301', CURRENT_DATE - INTERVAL '550 days', 'ACTIVE', 'IOBA0001029386'),
('MBR-015', 'Subhas Basak', '+91-9831012315', 'subhas.basak@shantipurtant.wb', 'Gopalpur Weavers Colony, Shantipur, Nadia, WB 741404', CURRENT_DATE - INTERVAL '520 days', 'ACTIVE', 'UBIN0543210987'),
('MBR-016', 'Balaram Sarkar', '+91-9831012316', 'balaram.sarkar@fuliatant.wb', 'Natun Fulia, Shantipur, Nadia, West Bengal 741402', CURRENT_DATE - INTERVAL '500 days', 'ACTIVE', 'UBIN0543210988'),
('MBR-017', 'Pranab Debnath', '+91-9831012317', 'pranab.debnath@dhaniakhali.wb', 'Gopinathpur, Dhaniakhali, Hooghly, West Bengal 712302', CURRENT_DATE - INTERVAL '470 days', 'ACTIVE', 'UBIN0543210989'),
('MBR-018', 'Mahadev Shettar', '+91-9844012318', 'mahadev.s@ilkalhandloom.kar', 'Khasbag Weaver Ward, Ilkal, Bagalkot, Karnataka 587125', CURRENT_DATE - INTERVAL '440 days', 'ACTIVE', 'CNRB0001122334'),
('MBR-019', 'Gangavva Pattar', '+91-9844012319', 'gangavva.p@ilkalhandloom.kar', 'Koli Street, Guledgudd, Bagalkot, Karnataka 587203', CURRENT_DATE - INTERVAL '410 days', 'ACTIVE', 'CNRB0001122335'),
('MBR-020', 'Chandrappa Somappa', '+91-9844012320', 'chandrappa.s@molakalmuru.kar', 'Weavers Lane, Molakalmuru, Chitradurga, Karnataka 577535', CURRENT_DATE - INTERVAL '380 days', 'ACTIVE', 'CNRB0001122336'),
('MBR-021', 'Rukmini Bai Kasat', '+91-9822012321', 'rukmini.kasat@paithanisilk.mh', 'Nath Nagar, Paithan, Chhatrapati Sambhajinagar, MH 431107', CURRENT_DATE - INTERVAL '350 days', 'ACTIVE', 'MAHB0000312456'),
('MBR-022', 'Eknath Shinde-Patil', '+91-9822012322', 'eknath.patil@yeolaweavers.mh', 'Angaonkar Galli, Yeola, Nashik, Maharashtra 423401', CURRENT_DATE - INTERVAL '320 days', 'ACTIVE', 'MAHB0000312457'),
('MBR-023', 'Dhaneshwar Kalita', '+91-9435012323', 'dhaneshwar.k@sualkuchisilk.as', 'Bamunpara, Sualkuchi, Kamrup, Assam 781103', CURRENT_DATE - INTERVAL '300 days', 'ACTIVE', 'SBIN0007812345'),
('MBR-024', 'Dipali Boro', '+91-9435012324', 'dipali.boro@sualkuchisilk.as', 'Bhatipara, Sualkuchi, Kamrup, Assam 781103', CURRENT_DATE - INTERVAL '280 days', 'ACTIVE', 'SBIN0007812346'),
-- Scenario 8: Members who will have NO allocation in current month
('MBR-025', 'Jitendra Vankar', '+91-9879012325', 'jitendra.vankar@bhujodi.gj', 'Bhujodi Craft Hamlet, Bhuj, Kutch, Gujarat 370020', CURRENT_DATE - INTERVAL '250 days', 'ACTIVE', 'BKID0001928374'),
('MBR-026', 'Meghji Premji Vankar', '+91-9879012326', 'meghji.vankar@bhujodi.gj', 'Sarli Village, Anjar, Kutch, Gujarat 370110', CURRENT_DATE - INTERVAL '220 days', 'ACTIVE', 'BKID0001928375'),
('MBR-027', 'Bhimji Shamji Vankar', '+91-9879012327', 'bhimji.vankar@bhujodi.gj', 'Kotay Craft Zone, Bhuj, Kutch, Gujarat 370001', CURRENT_DATE - INTERVAL '200 days', 'ACTIVE', 'BKID0001928376'),
('MBR-028', 'Dinesh Ansari', '+91-9415012328', 'dinesh.ansari@kotadoria.rj', 'Kaithun Weavers Nagar, Kota, Rajasthan 325001', CURRENT_DATE - INTERVAL '180 days', 'ACTIVE', 'BARB0KOTAJH12'),
('MBR-029', 'Kavita Rathore', '+91-9415012329', 'kavita.rathore@kotadoria.rj', 'Nanta Weaving Center, Kota, Rajasthan 324008', CURRENT_DATE - INTERVAL '160 days', 'ACTIVE', 'BARB0KOTAJH13'),
('MBR-030', 'Kishore Salvi', '+91-9879012330', 'kishore.salvi@patolaart.gj', 'Salviwada, Patan, Gujarat 384265', CURRENT_DATE - INTERVAL '140 days', 'ACTIVE', 'BKID0001928377'),
-- Inactive & Suspended Members
('MBR-031', 'Gopal Chandra Nath', '+91-9831012331', 'gopal.nath@bengalloom.wb', 'Begampur, Hooghly, West Bengal 712306', CURRENT_DATE - INTERVAL '700 days', 'INACTIVE', 'UBIN0543210990'),
('MBR-032', 'Nageshwar Rao', '+91-9440012332', 'nageshwar.rao@mangalagiri.ap', 'Kothapet, Mangalagiri, Guntur, AP 522503', CURRENT_DATE - INTERVAL '650 days', 'INACTIVE', 'ANDB00004128904'),
('MBR-033', 'Bhupen Swargiary', '+91-9435012333', 'bhupen.s@kamrupweavers.as', 'Hajo Handloom Path, Kamrup, Assam 781102', CURRENT_DATE - INTERVAL '400 days', 'INACTIVE', 'SBIN0007812347'),
('MBR-034', 'Maheshwar Sahu', '+91-9845012334', 'maheshwar.sahu@bargarh.org', 'Barpali Master Weavers Block, Bargarh, Odisha 768029', CURRENT_DATE - INTERVAL '500 days', 'SUSPENDED', 'SBIN00014238912'),
('MBR-035', 'Zameer Ahmed', '+91-9415012335', 'zameer.ahmed@varanasi.org', 'Alaipura Silk Compound, Varanasi, UP 221001', CURRENT_DATE - INTERVAL '450 days', 'SUSPENDED', 'BARB0VARANA453');

-- ----------------------------------------------------------------------------
-- 2. SEED CUSTOMERS (18 Realistic Wholesale, Apex Co-ops & Design Houses)
-- ----------------------------------------------------------------------------
INSERT INTO customers (customer_code, customer_name, phone, email, address) VALUES
('CUST-001', 'Fabindia Overseas Pvt Ltd', '+91-11-40692000', 'procurement@fabindia.net', 'Plot 10, Local Shopping Centre, Nelson Mandela Marg, Vasant Kunj, New Delhi 110070'),
('CUST-002', 'Central Cottage Industries Corp of India', '+91-11-23320439', 'orders@cottageindustries.gov.in', 'Jawahar Vyapar Bhawan, Janpath, HC Mathur Lane, New Delhi 110001'),
('CUST-003', 'TRIFED (Ministry of Tribal Affairs)', '+91-11-26569064', 'tribalcrafts@trifed.gov.in', 'NCUI Building, 3 Siri Institutional Area, August Kranti Marg, New Delhi 110016'),
('CUST-004', 'Boyanika (Odisha State Co-op Society)', '+91-674-2530182', 'procure@boyanika.org', 'Pandit Jawaharlal Nehru Marg, Ashok Nagar, Bhubaneswar, Odisha 751009'),
('CUST-005', 'Co-optex (Tamil Nadu Handloom Weavers)', '+91-44-28192147', 'trade@cooptex.com', 'Co-optex Towers, 350 Pantheon Road, Egmore, Chennai, Tamil Nadu 600008'),
('CUST-006', 'Dastkar Crafts Society', '+91-11-26808633', 'crafts@dastkar.org', 'Nature Bazaar, Kisan Haat, Andheria Modh, Anuvrat Marg, New Delhi 110074'),
('CUST-007', 'Anokhi Heritage Textiles', '+91-141-2701555', 'buyer@anokhi.com', '2 Tilak Marg, C-Scheme, Jaipur, Rajasthan 302005'),
('CUST-008', 'Good Earth Design Studio', '+91-22-24951954', 'sourcing@goodearth.in', 'Tulsi Pipe Road, Lower Parel West, Mumbai, Maharashtra 400013'),
('CUST-009', 'Raw Mango Luxury Handlooms', '+91-11-41064648', 'studio@rawmango.com', 'Angoori Badi, Farm 2, Sultanpur Mandi Road, Mehrauli, New Delhi 110030'),
('CUST-010', 'Hantex (Kerala Apex Co-op Society)', '+91-471-2472171', 'info@hantexkerala.com', 'PB No. 419, Thiruvananthapuram, Kerala 695001'),
('CUST-011', 'APCO (Andhra Pradesh Weavers Co-op)', '+91-866-2577281', 'tenders@apcohandlooms.com', 'Industrial Estate, Auto Nagar, Vijayawada, Andhra Pradesh 520007'),
('CUST-012', 'Sasha Association for Fair Trade', '+91-33-24754322', 'merchandise@sashaworld.com', '124 Mirza Ghalib Street, Taltala, Kolkata, West Bengal 700016'),
('CUST-013', 'Antaran Artisan Craft (Tata Trusts)', '+91-22-66658282', 'craftinitiative@tatatrusts.org', 'Bombay House, 24 Homi Mody Street, Fort, Mumbai 400001'),
('CUST-014', 'Khadi and Village Industries Commission', '+91-22-26711586', 'b2b@kvic.gov.in', 'Gramodaya, 3 Irla Road, Vile Parle West, Mumbai 400056'),
('CUST-015', 'Jaypore (Aditya Birla Fashion & Retail)', '+91-120-6137600', 'vendorrelations@jaypore.com', 'Khaitan Compound, Plot No. 8, Sector 125, Noida, UP 201301'),
('CUST-016', 'Reliance Trends Swadesh Handloom', '+91-22-44770000', 'swadesh@ril.com', 'Maker Chambers IV, Nariman Point, Mumbai, Maharashtra 400021'),
('CUST-017', 'Mother Earth Retail Pvt Ltd', '+91-80-41235678', 'sourcing@motherearth.co.in', '77/A, Industrial Suburb, Yeshwantpur, Bengaluru, Karnataka 560022'),
('CUST-018', 'Sarvodaya Ashram Handloom Trust', '+91-522-2615432', 'sarvodaya.handlooms@lucknow.org', 'Gandhi Bhawan, Kaiserbagh, Lucknow, Uttar Pradesh 226001');

-- ----------------------------------------------------------------------------
-- 3. SEED YARN TYPES (10 Standard Raw Yarn Stock Items)
-- ----------------------------------------------------------------------------
INSERT INTO yarn_types (yarn_code, yarn_name, unit, cost_per_kg, description) VALUES
('YRN-COT-60', '2/60s Combed Organic Cotton', 'kg', 380.00, 'Fine warp/weft combed organic cotton for dress materials and shirting'),
('YRN-COT-80', '2/80s Giza Mercerized Cotton', 'kg', 520.00, 'Extra-long staple Egyptian Giza mercerized yarn for high-density count fabric'),
('YRN-COT-100', '2/100s Superfine Cotton', 'kg', 650.00, 'Superfine muslin grade cotton for Jamdani and Dhaniakhali saris'),
('YRN-SLK-MUL', '20/22D Mulberry Raw Silk', 'kg', 4800.00, 'Grade 4A twisted mulberry filature silk yarn for Kanchipuram and Banarasi warp'),
('YRN-SLK-TUS', 'Tussar Wild Silk Reeled 35D', 'kg', 3900.00, 'Natural golden wild forest Tussar silk for Odisha Ikat and tribal motifs'),
('YRN-SLK-ERI', 'Eri Spun Silk Mill-Spun 2/60Nm', 'kg', 2600.00, 'Ahimsa/peace thermal spun silk with soft woollen-cotton hybrid feel'),
('YRN-WOL-MER', '64s Merino Blended Wool Yarn', 'kg', 1150.00, 'Australian Merino crossbred fleece yarn for handwoven stoles and shawls'),
('YRN-ZRI-GLD', 'Pure Metallic Zari Thread 24K Gilt', 'kg', 8500.00, 'Silver electroplated real copper filament with micron gold gilt for brocades'),
('YRN-LIN-BEL', '40 Lea Natural Belgian Linen', 'kg', 1400.00, 'Long staple wet-spun pure flax linen yarn for export yardage'),
('YRN-BAM-COT', '40s Bamboo-Cotton Blended Yarn', 'kg', 450.00, 'Eco-friendly breathable blend of 50% bamboo viscose and 50% sustainable cotton');

-- ----------------------------------------------------------------------------
-- 4. SEED ORDERS (28 Orders across Completed, In-Progress, Overdue, Placed, Cancelled)
-- ----------------------------------------------------------------------------
-- Completed Orders (1 to 10)
INSERT INTO orders (order_number, customer_id, order_date, due_date, status, total_amount, notes) VALUES
('ORD-2026-001', 1, CURRENT_DATE - INTERVAL '90 days', CURRENT_DATE - INTERVAL '40 days', 'COMPLETED', 148000.00, 'Autumn Sambalpuri Ikat collection for Fabindia nationwide stores'),
('ORD-2026-002', 2, CURRENT_DATE - INTERVAL '85 days', CURRENT_DATE - INTERVAL '35 days', 'COMPLETED', 215000.00, 'CCIC Janpath Emporium Banarasi Silk Brocade Dupatta collection'),
('ORD-2026-003', 4, CURRENT_DATE - INTERVAL '80 days', CURRENT_DATE - INTERVAL '30 days', 'COMPLETED', 98000.00, 'Boyanika Nuapatna Khandua Pata ceremonial silk fabric run'),
('ORD-2026-004', 5, CURRENT_DATE - INTERVAL '75 days', CURRENT_DATE - INTERVAL '25 days', 'COMPLETED', 320000.00, 'Co-optex Kanchipuram Pure Mulberry Silk temple border saris'),
('ORD-2026-005', 7, CURRENT_DATE - INTERVAL '70 days', CURRENT_DATE - INTERVAL '20 days', 'COMPLETED', 112000.00, 'Anokhi Chanderi handwoven cotton-silk yardage for block printing'),
('ORD-2026-006', 8, CURRENT_DATE - INTERVAL '65 days', CURRENT_DATE - INTERVAL '15 days', 'COMPLETED', 185000.00, 'Good Earth Tussar silk yardage with natural vegetable dyes'),
('ORD-2026-007', 9, CURRENT_DATE - INTERVAL '60 days', CURRENT_DATE - INTERVAL '10 days', 'COMPLETED', 245000.00, 'Raw Mango Pochampally Double Ikat geometric silk yardage'),
('ORD-2026-008', 11, CURRENT_DATE - INTERVAL '58 days', CURRENT_DATE - INTERVAL '8 days', 'COMPLETED', 89000.00, 'APCO Mangalagiri heavy cotton shirting and yardage'),
('ORD-2026-009', 13, CURRENT_DATE - INTERVAL '55 days', CURRENT_DATE - INTERVAL '5 days', 'COMPLETED', 135000.00, 'Tata Trust Antaran Kamrup Eri silk winter stole collection'),
('ORD-2026-010', 14, CURRENT_DATE - INTERVAL '50 days', CURRENT_DATE - INTERVAL '2 days', 'COMPLETED', 76000.00, 'KVIC Khadi organic cotton natural unbleached yardage');

-- Overdue Orders (Past due date and still IN_PROGRESS or PLACED) (11 to 16)
INSERT INTO orders (order_number, customer_id, order_date, due_date, status, total_amount, notes) VALUES
('ORD-2026-011', 1, CURRENT_DATE - INTERVAL '55 days', CURRENT_DATE - INTERVAL '20 days', 'IN_PROGRESS', 165000.00, 'Fabindia Festive Ilkal red-border yardage (DELAYED: Loom re-warping)'),
('ORD-2026-012', 3, CURRENT_DATE - INTERVAL '50 days', CURRENT_DATE - INTERVAL '15 days', 'IN_PROGRESS', 210000.00, 'TRIFED National Tribal Craft Expo Tussar ghicha yardage (OVERDUE)'),
('ORD-2026-013', 6, CURRENT_DATE - INTERVAL '45 days', CURRENT_DATE - INTERVAL '10 days', 'IN_PROGRESS', 94000.00, 'Dastkar Nature Bazaar Dhaniakhali superfine cotton stoles (OVERDUE)'),
('ORD-2026-014', 15, CURRENT_DATE - INTERVAL '40 days', CURRENT_DATE - INTERVAL '7 days', 'IN_PROGRESS', 178000.00, 'Jaypore Paithani peacock-motif border silks (OVERDUE: Zari shortage)'),
('ORD-2026-015', 16, CURRENT_DATE - INTERVAL '38 days', CURRENT_DATE - INTERVAL '5 days', 'IN_PROGRESS', 310000.00, 'Reliance Swadesh Banarasi Katan silk fabric bolts (OVERDUE)'),
('ORD-2026-016', 17, CURRENT_DATE - INTERVAL '35 days', CURRENT_DATE - INTERVAL '2 days', 'IN_PROGRESS', 125000.00, 'Mother Earth Natural Dyed Belgian Linen running yardage (OVERDUE)');

-- In-Progress Orders on track (17 to 24)
INSERT INTO orders (order_number, customer_id, order_date, due_date, status, total_amount, notes) VALUES
('ORD-2026-017', 2, CURRENT_DATE - INTERVAL '25 days', CURRENT_DATE + INTERVAL '15 days', 'IN_PROGRESS', 190000.00, 'CCIC Luxury Pochampally Telia Rumal silk fabric run'),
('ORD-2026-018', 4, CURRENT_DATE - INTERVAL '22 days', CURRENT_DATE + INTERVAL '18 days', 'IN_PROGRESS', 130000.00, 'Boyanika Sambalpuri Bomkai cotton curtain yardage'),
('ORD-2026-019', 5, CURRENT_DATE - INTERVAL '20 days', CURRENT_DATE + INTERVAL '20 days', 'IN_PROGRESS', 280000.00, 'Co-optex Traditional Kanchi pure zari border dhotis and yardage'),
('ORD-2026-020', 7, CURRENT_DATE - INTERVAL '18 days', CURRENT_DATE + INTERVAL '25 days', 'IN_PROGRESS', 145000.00, 'Anokhi Kota Doria checkered gossamer fabric for summer line'),
('ORD-2026-021', 8, CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + INTERVAL '30 days', 'IN_PROGRESS', 220000.00, 'Good Earth Bamboo-Cotton botanical dyed bedding yardage'),
('ORD-2026-022', 10, CURRENT_DATE - INTERVAL '12 days', CURRENT_DATE + INTERVAL '35 days', 'IN_PROGRESS', 105000.00, 'Hantex Balaramapuram Kasavu gold tissue cotton shirting'),
('ORD-2026-023', 12, CURRENT_DATE - INTERVAL '10 days', CURRENT_DATE + INTERVAL '40 days', 'IN_PROGRESS', 85000.00, 'Sasha Fair Trade certified organic cotton kitchen linen run'),
('ORD-2026-024', 18, CURRENT_DATE - INTERVAL '8 days', CURRENT_DATE + INTERVAL '45 days', 'IN_PROGRESS', 72000.00, 'Sarvodaya Khadi heavy twill weave cotton upholstery');

-- Placed New Orders (25 to 27)
INSERT INTO orders (order_number, customer_id, order_date, due_date, status, total_amount, notes) VALUES
('ORD-2026-025', 1, CURRENT_DATE - INTERVAL '3 days', CURRENT_DATE + INTERVAL '50 days', 'PLACED', 160000.00, 'Fabindia Spring Summer Sambalpuri floral motif yardage contract'),
('ORD-2026-026', 9, CURRENT_DATE - INTERVAL '2 days', CURRENT_DATE + INTERVAL '55 days', 'PLACED', 295000.00, 'Raw Mango Chanderi Pattu silk metallic sheen limited yardage'),
('ORD-2026-027', 15, CURRENT_DATE - INTERVAL '1 day', CURRENT_DATE + INTERVAL '60 days', 'PLACED', 140000.00, 'Jaypore Festive Patola silk geometric pattern order');

-- Cancelled Order (28)
INSERT INTO orders (order_number, customer_id, order_date, due_date, status, total_amount, notes) VALUES
('ORD-2026-028', 12, CURRENT_DATE - INTERVAL '40 days', CURRENT_DATE - INTERVAL '10 days', 'CANCELLED', 60000.00, 'Buyer specifications revised due to export tariff changes; cancelled by customer');

-- ----------------------------------------------------------------------------
-- 5. SEED ORDER ITEMS (48 Lines specifying fabrics, metres, and rate)
-- ----------------------------------------------------------------------------
INSERT INTO order_items (order_id, fabric_type, required_metres, rate_per_metre) VALUES
-- ORD-001 (Completed)
(1, 'Sambalpuri Ikat Cotton 60s', 250.00, 320.00),
(1, 'Sambalpuri Cotton Border Yardage', 150.00, 453.33),
-- ORD-002 (Completed)
(2, 'Banarasi Katan Silk Brocade', 120.00, 1250.00),
(2, 'Banarasi Tanchoi Silk Yardage', 80.00, 812.50),
-- ORD-003 (Completed)
(3, 'Nuapatna Khandua Silk Pata', 100.00, 980.00),
-- ORD-004 (Completed)
(4, 'Kanchipuram Silk Korvai Yardage', 160.00, 1450.00),
(4, 'Kanchipuram Heavy Zari Border Fabric', 80.00, 1100.00),
-- ORD-005 (Completed)
(5, 'Chanderi Cotton-Silk Sheer', 200.00, 560.00),
-- ORD-006 (Completed)
(6, 'Tussar Wild Silk Natural Yardage', 180.00, 750.00),
(6, 'Tussar Ghicha Textured Fabric', 100.00, 500.00),
-- ORD-007 (Completed)
(7, 'Pochampally Double Ikat Silk', 140.00, 1350.00),
(7, 'Pochampally Single Ikat Cotton', 120.00, 466.67),
-- ORD-008 (Completed)
(8, 'Mangalagiri Nizam Border Cotton', 250.00, 356.00),
-- ORD-009 (Completed)
(9, 'Assam Eri Peace Silk Twill', 150.00, 900.00),
-- ORD-010 (Completed)
(10, 'KVIC Organic Khadi Muslin', 300.00, 253.33),

-- ORD-011 (Overdue)
(11, 'Ilkal Chikki Paras Cotton-Silk', 220.00, 500.00),
(11, 'Ilkal Kasuti Embroidered Base', 100.00, 550.00),
-- ORD-012 (Overdue)
(12, 'Tribal Tussar Handspun Weave', 240.00, 650.00),
(12, 'Tussar-Eri Blended Winter Yardage', 90.00, 600.00),
-- ORD-013 (Overdue)
(13, 'Dhaniakhali Fine Cotton 100s', 200.00, 470.00),
-- ORD-014 (Overdue)
(14, 'Paithani Asavali Silk Yardage', 110.00, 1200.00),
(14, 'Paithani Narali Border Fabric', 70.00, 657.14),
-- ORD-015 (Overdue)
(15, 'Banarasi Jangla Heavy Brocade', 150.00, 1400.00),
(15, 'Banarasi Organza Zari Sheer', 100.00, 1000.00),
-- ORD-016 (Overdue)
(16, 'Belgian Linen Plain Weave Yardage', 180.00, 694.44),

-- ORD-017 (In Progress)
(17, 'Pochampally Telia Rumal Pattern Fabric', 160.00, 850.00),
(17, 'Pochampally Ikat Silk Shirting', 90.00, 600.00),
-- ORD-018 (In Progress)
(18, 'Sambalpuri Bomkai Cotton Yardage', 220.00, 420.00),
(18, 'Sambalpuri Fish-Motif Curtain Fabric', 120.00, 313.33),
-- ORD-019 (In Progress)
(19, 'Kanchi Silk Zari Dhoti Yardage', 150.00, 1200.00),
(19, 'Kanchi Plain Silk shirting', 100.00, 1000.00),
-- ORD-020 (In Progress)
(20, 'Kota Doria Khat Checked Gossamer', 280.00, 380.00),
(20, 'Kota Doria Zari Border Yardage', 90.00, 428.89),
-- ORD-021 (In Progress)
(21, 'Bamboo-Cotton Botanical Dyed Cloth', 320.00, 450.00),
(21, 'Bamboo-Cotton Herringbone Bedding', 180.00, 422.22),
-- ORD-022 (In Progress)
(22, 'Balaramapuram Kasavu Cotton', 240.00, 437.50),
-- ORD-023 (In Progress)
(23, 'Fair Trade Striped Table Linen', 200.00, 425.00),
-- ORD-024 (In Progress)
(24, 'Sarvodaya Heavy Khadi Twill 40s', 250.00, 288.00),

-- ORD-025 (Placed)
(25, 'Sambalpuri Floral Bandha Silk', 180.00, 888.89),
-- ORD-026 (Placed)
(26, 'Chanderi Gold Bootti Tissue Silk', 160.00, 1300.00),
(26, 'Chanderi Silk-Cotton Plain Weft', 120.00, 725.00),
-- ORD-027 (Placed)
(27, 'Patola Double Ikat Silk Yardage', 90.00, 1555.56),

-- ORD-028 (Cancelled)
(28, 'Organic Fair Trade Canvas', 150.00, 400.00);

-- ----------------------------------------------------------------------------
-- 6. SEED ALLOCATIONS (46 Work Assignments to Weavers)
-- ----------------------------------------------------------------------------
INSERT INTO allocations (order_id, member_id, order_item_id, allocation_date, target_metres, status) VALUES
-- Completed Allocations (ORD-001 to ORD-010)
(1, 1, 1, CURRENT_DATE - INTERVAL '88 days', 130.00, 'COMPLETED'),
(1, 2, 1, CURRENT_DATE - INTERVAL '88 days', 120.00, 'COMPLETED'),
(1, 3, 2, CURRENT_DATE - INTERVAL '87 days', 150.00, 'COMPLETED'),
(2, 10, 3, CURRENT_DATE - INTERVAL '84 days', 70.00, 'COMPLETED'),
(2, 11, 3, CURRENT_DATE - INTERVAL '84 days', 50.00, 'COMPLETED'),
(2, 10, 4, CURRENT_DATE - INTERVAL '83 days', 80.00, 'COMPLETED'),
(3, 3, 5, CURRENT_DATE - INTERVAL '79 days', 55.00, 'COMPLETED'),
(3, 4, 5, CURRENT_DATE - INTERVAL '79 days', 45.00, 'COMPLETED'),
(4, 12, 6, CURRENT_DATE - INTERVAL '74 days', 90.00, 'COMPLETED'),
(4, 13, 6, CURRENT_DATE - INTERVAL '74 days', 70.00, 'COMPLETED'),
(4, 12, 7, CURRENT_DATE - INTERVAL '74 days', 80.00, 'COMPLETED'),
(5, 8, 8, CURRENT_DATE - INTERVAL '69 days', 110.00, 'COMPLETED'),
(5, 9, 8, CURRENT_DATE - INTERVAL '69 days', 90.00, 'COMPLETED'),
(6, 1, 9, CURRENT_DATE - INTERVAL '64 days', 100.00, 'COMPLETED'),
(6, 2, 9, CURRENT_DATE - INTERVAL '64 days', 80.00, 'COMPLETED'),
(6, 3, 10, CURRENT_DATE - INTERVAL '64 days', 100.00, 'COMPLETED'),
(7, 5, 11, CURRENT_DATE - INTERVAL '59 days', 80.00, 'COMPLETED'),
(7, 6, 11, CURRENT_DATE - INTERVAL '59 days', 60.00, 'COMPLETED'),
(7, 7, 12, CURRENT_DATE - INTERVAL '59 days', 120.00, 'COMPLETED'),
(8, 7, 13, CURRENT_DATE - INTERVAL '57 days', 130.00, 'COMPLETED'),
(8, 5, 13, CURRENT_DATE - INTERVAL '57 days', 120.00, 'COMPLETED'),
(9, 23, 14, CURRENT_DATE - INTERVAL '54 days', 80.00, 'COMPLETED'),
(9, 24, 14, CURRENT_DATE - INTERVAL '54 days', 70.00, 'COMPLETED'),
(10, 15, 15, CURRENT_DATE - INTERVAL '49 days', 160.00, 'COMPLETED'),
(10, 16, 15, CURRENT_DATE - INTERVAL '49 days', 140.00, 'COMPLETED'),

-- Overdue Allocations (ORD-011 to ORD-016)
(11, 18, 16, CURRENT_DATE - INTERVAL '53 days', 120.00, 'IN_PROGRESS'),
(11, 19, 16, CURRENT_DATE - INTERVAL '53 days', 100.00, 'IN_PROGRESS'),
(11, 18, 17, CURRENT_DATE - INTERVAL '52 days', 100.00, 'IN_PROGRESS'),
(12, 1, 18, CURRENT_DATE - INTERVAL '48 days', 140.00, 'IN_PROGRESS'),
(12, 4, 18, CURRENT_DATE - INTERVAL '48 days', 100.00, 'IN_PROGRESS'),
(12, 2, 19, CURRENT_DATE - INTERVAL '47 days', 90.00, 'IN_PROGRESS'),
(13, 15, 20, CURRENT_DATE - INTERVAL '43 days', 110.00, 'IN_PROGRESS'),
(13, 17, 20, CURRENT_DATE - INTERVAL '43 days', 90.00, 'IN_PROGRESS'),
(14, 21, 21, CURRENT_DATE - INTERVAL '39 days', 60.00, 'IN_PROGRESS'),
(14, 22, 21, CURRENT_DATE - INTERVAL '39 days', 50.00, 'IN_PROGRESS'),
(15, 10, 23, CURRENT_DATE - INTERVAL '36 days', 90.00, 'IN_PROGRESS'),
(15, 11, 23, CURRENT_DATE - INTERVAL '36 days', 60.00, 'IN_PROGRESS'),
(16, 14, 25, CURRENT_DATE - INTERVAL '34 days', 180.00, 'IN_PROGRESS'),

-- Current Month In-Progress Allocations (ORD-017 to ORD-024)
(17, 5, 26, CURRENT_DATE - INTERVAL '20 days', 90.00, 'IN_PROGRESS'),
(17, 6, 26, CURRENT_DATE - INTERVAL '20 days', 70.00, 'IN_PROGRESS'),
(18, 1, 28, CURRENT_DATE - INTERVAL '18 days', 120.00, 'IN_PROGRESS'),
(18, 2, 28, CURRENT_DATE - INTERVAL '18 days', 100.00, 'IN_PROGRESS'),
(19, 12, 30, CURRENT_DATE - INTERVAL '16 days', 90.00, 'ALLOCATED'),
(19, 13, 30, CURRENT_DATE - INTERVAL '16 days', 60.00, 'ALLOCATED'),
(20, 8, 32, CURRENT_DATE - INTERVAL '14 days', 150.00, 'IN_PROGRESS'),
(21, 15, 34, CURRENT_DATE - INTERVAL '10 days', 170.00, 'ALLOCATED');

-- Notice: Members 25 to 30 have NO allocations in the current month (satisfying Scenario 8).

-- ----------------------------------------------------------------------------
-- 7. SEED YARN ISSUES (58 Raw Yarn Store Distribution Records)
-- ----------------------------------------------------------------------------
INSERT INTO yarn_issues (order_id, member_id, yarn_type_id, allocation_id, issue_date, quantity_kg, issue_reference) VALUES
-- Yarn for Order 1 (Allocations 1, 2, 3)
(1, 1, 1, 1, CURRENT_DATE - INTERVAL '88 days', 28.50, 'YIS-2026-001'),
(1, 2, 1, 2, CURRENT_DATE - INTERVAL '88 days', 26.00, 'YIS-2026-002'),
(1, 3, 1, 3, CURRENT_DATE - INTERVAL '87 days', 33.00, 'YIS-2026-003'),
-- Yarn for Order 2 (Allocations 4, 5, 6) - Mulberry silk + Zari (Scenario 10)
(2, 10, 4, 4, CURRENT_DATE - INTERVAL '84 days', 12.00, 'YIS-2026-004'),
(2, 10, 8, 4, CURRENT_DATE - INTERVAL '84 days', 3.50, 'YIS-2026-005'),
(2, 11, 4, 5, CURRENT_DATE - INTERVAL '84 days', 9.00, 'YIS-2026-006'),
(2, 11, 8, 5, CURRENT_DATE - INTERVAL '84 days', 2.50, 'YIS-2026-007'),
(2, 10, 4, 6, CURRENT_DATE - INTERVAL '83 days', 14.00, 'YIS-2026-008'),
-- Yarn for Order 3 (Allocations 7, 8)
(3, 3, 4, 7, CURRENT_DATE - INTERVAL '79 days', 9.50, 'YIS-2026-009'),
(3, 4, 4, 8, CURRENT_DATE - INTERVAL '79 days', 8.00, 'YIS-2026-010'),
-- Yarn for Order 4 (Allocations 9, 10, 11) - Silk + Zari
(4, 12, 4, 9, CURRENT_DATE - INTERVAL '74 days', 18.00, 'YIS-2026-011'),
(4, 12, 8, 9, CURRENT_DATE - INTERVAL '74 days', 4.00, 'YIS-2026-012'),
(4, 13, 4, 10, CURRENT_DATE - INTERVAL '74 days', 14.00, 'YIS-2026-013'),
(4, 12, 4, 11, CURRENT_DATE - INTERVAL '73 days', 15.50, 'YIS-2026-014'),
(4, 12, 8, 11, CURRENT_DATE - INTERVAL '73 days', 3.50, 'YIS-2026-015'),
-- Yarn for Order 5 (Allocations 12, 13) - Cotton 80s + Mulberry Silk
(5, 8, 2, 12, CURRENT_DATE - INTERVAL '69 days', 12.00, 'YIS-2026-016'),
(5, 8, 4, 12, CURRENT_DATE - INTERVAL '69 days', 8.50, 'YIS-2026-017'),
(5, 9, 2, 13, CURRENT_DATE - INTERVAL '69 days', 10.00, 'YIS-2026-018'),
(5, 9, 4, 13, CURRENT_DATE - INTERVAL '69 days', 7.00, 'YIS-2026-019'),
-- Yarn for Order 6 (Allocations 14, 15, 16) - Tussar Silk
(6, 1, 5, 14, CURRENT_DATE - INTERVAL '64 days', 21.00, 'YIS-2026-020'),
(6, 2, 5, 15, CURRENT_DATE - INTERVAL '64 days', 17.00, 'YIS-2026-021'),
(6, 3, 5, 16, CURRENT_DATE - INTERVAL '64 days', 22.00, 'YIS-2026-022'),
-- Yarn for Order 7 (Allocations 17, 18, 19) - Silk + Mercerized Cotton
(7, 5, 4, 17, CURRENT_DATE - INTERVAL '59 days', 14.50, 'YIS-2026-023'),
(7, 6, 4, 18, CURRENT_DATE - INTERVAL '59 days', 11.00, 'YIS-2026-024'),
(7, 7, 2, 19, CURRENT_DATE - INTERVAL '59 days', 25.00, 'YIS-2026-025'),
-- Yarn for Order 8 (Allocations 20, 21) - Cotton 60s
(8, 7, 1, 20, CURRENT_DATE - INTERVAL '57 days', 27.50, 'YIS-2026-026'),
(8, 5, 1, 21, CURRENT_DATE - INTERVAL '57 days', 25.00, 'YIS-2026-027'),
-- Yarn for Order 9 (Allocations 22, 23) - Eri Peace Silk
(9, 23, 6, 22, CURRENT_DATE - INTERVAL '54 days', 18.00, 'YIS-2026-028'),
(9, 24, 6, 23, CURRENT_DATE - INTERVAL '54 days', 16.00, 'YIS-2026-029'),
-- Yarn for Order 10 (Allocations 24, 25) - Cotton 100s
(10, 15, 3, 24, CURRENT_DATE - INTERVAL '49 days', 23.00, 'YIS-2026-030'),
(10, 16, 3, 25, CURRENT_DATE - INTERVAL '49 days', 20.00, 'YIS-2026-031'),

-- Yarn for Overdue Orders (Allocations 26 to 37)
(11, 18, 1, 26, CURRENT_DATE - INTERVAL '53 days', 25.00, 'YIS-2026-032'),
(11, 19, 1, 27, CURRENT_DATE - INTERVAL '53 days', 21.00, 'YIS-2026-033'),
(11, 18, 4, 28, CURRENT_DATE - INTERVAL '52 days', 15.00, 'YIS-2026-034'),
(12, 1, 5, 29, CURRENT_DATE - INTERVAL '48 days', 30.00, 'YIS-2026-035'),
(12, 4, 5, 30, CURRENT_DATE - INTERVAL '48 days', 22.00, 'YIS-2026-036'),
(12, 2, 6, 31, CURRENT_DATE - INTERVAL '47 days', 19.00, 'YIS-2026-037'),
(13, 15, 3, 32, CURRENT_DATE - INTERVAL '43 days', 16.00, 'YIS-2026-038'),
(13, 17, 3, 33, CURRENT_DATE - INTERVAL '43 days', 13.50, 'YIS-2026-039'),
(14, 21, 4, 34, CURRENT_DATE - INTERVAL '39 days', 12.00, 'YIS-2026-040'),
(14, 21, 8, 34, CURRENT_DATE - INTERVAL '39 days', 3.00, 'YIS-2026-041'),
(14, 22, 4, 35, CURRENT_DATE - INTERVAL '39 days', 10.00, 'YIS-2026-042'),
(14, 22, 8, 35, CURRENT_DATE - INTERVAL '39 days', 2.00, 'YIS-2026-043'),
(15, 10, 4, 36, CURRENT_DATE - INTERVAL '36 days', 19.00, 'YIS-2026-044'),
(15, 10, 8, 36, CURRENT_DATE - INTERVAL '36 days', 4.50, 'YIS-2026-045'),
(15, 11, 4, 37, CURRENT_DATE - INTERVAL '36 days', 13.00, 'YIS-2026-046'),
(16, 14, 9, 38, CURRENT_DATE - INTERVAL '34 days', 38.00, 'YIS-2026-047'),

-- Yarn for Current In-Progress Orders
(17, 5, 4, 39, CURRENT_DATE - INTERVAL '20 days', 16.00, 'YIS-2026-048'),
(17, 6, 4, 40, CURRENT_DATE - INTERVAL '20 days', 12.50, 'YIS-2026-049'),
(18, 1, 1, 41, CURRENT_DATE - INTERVAL '18 days', 26.00, 'YIS-2026-050'),
(18, 2, 1, 42, CURRENT_DATE - INTERVAL '18 days', 21.50, 'YIS-2026-051'),
(19, 12, 4, 43, CURRENT_DATE - INTERVAL '15 days', 17.00, 'YIS-2026-052'),
(19, 13, 4, 44, CURRENT_DATE - INTERVAL '15 days', 11.00, 'YIS-2026-053'),
(20, 8, 2, 45, CURRENT_DATE - INTERVAL '13 days', 28.00, 'YIS-2026-054'),
(21, 15, 10, 46, CURRENT_DATE - INTERVAL '9 days', 34.00, 'YIS-2026-055'),

-- Additional supplementary issues demonstrating member multiple issues (Scenario 4)
(1, 1, 1, 1, CURRENT_DATE - INTERVAL '70 days', 3.00, 'YIS-2026-056'),
(4, 12, 8, 9, CURRENT_DATE - INTERVAL '60 days', 1.00, 'YIS-2026-057'),
(11, 18, 1, 26, CURRENT_DATE - INTERVAL '30 days', 4.00, 'YIS-2026-058');

-- ----------------------------------------------------------------------------
-- 8. SEED FABRIC RECEIPTS (56 Intake Inspections)
-- ----------------------------------------------------------------------------
INSERT INTO fabric_receipts (allocation_id, member_id, receipt_date, quantity_metres, quality_status, receipt_reference, remarks) VALUES
-- Completed Receipts for Order 1 (Allocations 1, 2, 3) - Note multiple receipts for weaver 1 (Scenario 5)
(1, 1, CURRENT_DATE - INTERVAL '60 days', 70.00, 'ACCEPTED', 'FRC-2026-001', 'First cut woven Sambalpuri fabric inspected'),
(1, 1, CURRENT_DATE - INTERVAL '45 days', 60.00, 'ACCEPTED', 'FRC-2026-002', 'Final cut completed satisfactorily'),
(2, 2, CURRENT_DATE - INTERVAL '44 days', 120.00, 'ACCEPTED', 'FRC-2026-003', 'Consistent warp tension and selvedge'),
(3, 3, CURRENT_DATE - INTERVAL '42 days', 150.00, 'ACCEPTED', 'FRC-2026-004', 'Border alignment verified clean'),

-- Order 2 (Allocations 4, 5, 6)
(4, 10, CURRENT_DATE - INTERVAL '40 days', 40.00, 'ACCEPTED', 'FRC-2026-005', 'High grade zari brocade cut 1'),
(4, 10, CURRENT_DATE - INTERVAL '37 days', 30.00, 'ACCEPTED', 'FRC-2026-006', 'High grade zari brocade cut 2'),
(5, 11, CURRENT_DATE - INTERVAL '38 days', 50.00, 'ACCEPTED', 'FRC-2026-007', 'Tanchoi weave inspected'),
(6, 10, CURRENT_DATE - INTERVAL '36 days', 80.00, 'ACCEPTED', 'FRC-2026-008', 'Silk fabric delivered with flawless motifs'),

-- Order 3 (Allocations 7, 8)
(7, 3, CURRENT_DATE - INTERVAL '33 days', 55.00, 'ACCEPTED', 'FRC-2026-009', 'Nuapatna tie-dye verified against approved swatch'),
(8, 4, CURRENT_DATE - INTERVAL '32 days', 45.00, 'ACCEPTED', 'FRC-2026-010', 'Full quota accepted'),

-- Order 4 (Allocations 9, 10, 11)
(9, 12, CURRENT_DATE - INTERVAL '30 days', 50.00, 'ACCEPTED', 'FRC-2026-011', 'Temple border silk yardage piece 1'),
(9, 12, CURRENT_DATE - INTERVAL '27 days', 40.00, 'ACCEPTED', 'FRC-2026-012', 'Temple border silk yardage piece 2'),
(10, 13, CURRENT_DATE - INTERVAL '28 days', 70.00, 'ACCEPTED', 'FRC-2026-013', 'Even zari beat-up in weft'),
(11, 12, CURRENT_DATE - INTERVAL '26 days', 80.00, 'ACCEPTED', 'FRC-2026-014', 'Heavy zari border approved'),

-- Order 5 (Allocations 12, 13)
(12, 8, CURRENT_DATE - INTERVAL '24 days', 110.00, 'ACCEPTED', 'FRC-2026-015', 'Sheer Chanderi fabric meets weight tolerance'),
(13, 9, CURRENT_DATE - INTERVAL '22 days', 90.00, 'ACCEPTED', 'FRC-2026-016', 'Chanderi plain sheer inspected'),

-- Order 6 (Allocations 14, 15, 16)
(14, 1, CURRENT_DATE - INTERVAL '20 days', 100.00, 'ACCEPTED', 'FRC-2026-017', 'Tussar wild silk natural sheen approved'),
(15, 2, CURRENT_DATE - INTERVAL '19 days', 80.00, 'ACCEPTED', 'FRC-2026-018', 'Tussar natural yardage accepted'),
(16, 3, CURRENT_DATE - INTERVAL '18 days', 98.00, 'ACCEPTED', 'FRC-2026-019', 'Ghicha texture accepted with slight slub variance'),

-- Order 7 (Allocations 17, 18, 19)
(17, 5, CURRENT_DATE - INTERVAL '16 days', 80.00, 'ACCEPTED', 'FRC-2026-020', 'Double Ikat geometric precision verified'),
(18, 6, CURRENT_DATE - INTERVAL '15 days', 60.00, 'ACCEPTED', 'FRC-2026-021', 'Silk tie-dye approved'),
(19, 7, CURRENT_DATE - INTERVAL '14 days', 120.00, 'ACCEPTED', 'FRC-2026-022', 'Single Ikat cotton yardage delivered'),

-- Order 8 (Allocations 20, 21)
(20, 7, CURRENT_DATE - INTERVAL '12 days', 130.00, 'ACCEPTED', 'FRC-2026-023', 'Mangalagiri Nizam border passed'),
(21, 5, CURRENT_DATE - INTERVAL '10 days', 120.00, 'ACCEPTED', 'FRC-2026-024', 'Mangalagiri standard width passed'),

-- Order 9 (Allocations 22, 23)
(22, 23, CURRENT_DATE - INTERVAL '9 days', 80.00, 'ACCEPTED', 'FRC-2026-025', 'Assam Eri silk approved for autumn line'),
(23, 24, CURRENT_DATE - INTERVAL '8 days', 70.00, 'ACCEPTED', 'FRC-2026-026', 'Eri spun cloth certified organic'),

-- Order 10 (Allocations 24, 25)
(24, 15, CURRENT_DATE - INTERVAL '7 days', 160.00, 'ACCEPTED', 'FRC-2026-027', 'Khadi fine count muslin approved'),
(25, 16, CURRENT_DATE - INTERVAL '6 days', 140.00, 'ACCEPTED', 'FRC-2026-028', 'Dhaniakhali weave verified'),

-- Partial & In-Progress Receipts for Overdue / In-Progress Orders (Demonstrating PARTIAL and REJECTED)
(26, 18, CURRENT_DATE - INTERVAL '15 days', 60.00, 'ACCEPTED', 'FRC-2026-029', 'Initial 60m of 120m target received'),
(26, 18, CURRENT_DATE - INTERVAL '4 days', 25.00, 'PARTIAL', 'FRC-2026-030', 'Uneven reed marks on 10m segment; partial pass'),
(27, 19, CURRENT_DATE - INTERVAL '12 days', 50.00, 'ACCEPTED', 'FRC-2026-031', 'First lot Ilkal yardage accepted'),
(28, 18, CURRENT_DATE - INTERVAL '8 days', 40.00, 'ACCEPTED', 'FRC-2026-032', 'Border yardage part receipt'),
(29, 1, CURRENT_DATE - INTERVAL '10 days', 70.00, 'ACCEPTED', 'FRC-2026-033', 'Tribal Tussar half quantity delivered'),
(29, 1, CURRENT_DATE - INTERVAL '2 days', 15.00, 'REJECTED', 'FRC-2026-034', 'Major pick variation and weft oil stain; rejected back to weaver for washing'),
(30, 4, CURRENT_DATE - INTERVAL '9 days', 55.00, 'ACCEPTED', 'FRC-2026-035', 'Part lot accepted'),
(31, 2, CURRENT_DATE - INTERVAL '11 days', 45.00, 'ACCEPTED', 'FRC-2026-036', 'Winter yardage intermediate receipt'),
(32, 15, CURRENT_DATE - INTERVAL '6 days', 60.00, 'ACCEPTED', 'FRC-2026-037', 'Dhaniakhali partial intake'),
(33, 17, CURRENT_DATE - INTERVAL '5 days', 45.00, 'PARTIAL', 'FRC-2026-038', 'Slight skew in border; partial acceptance at discounted wage rate'),
(34, 21, CURRENT_DATE - INTERVAL '14 days', 30.00, 'ACCEPTED', 'FRC-2026-039', 'Paithani peacock motif part 1 approved'),
(35, 22, CURRENT_DATE - INTERVAL '13 days', 25.00, 'ACCEPTED', 'FRC-2026-040', 'Paithani border part 1 approved'),
(36, 10, CURRENT_DATE - INTERVAL '7 days', 45.00, 'ACCEPTED', 'FRC-2026-041', 'Banarasi jangla half lot received'),
(37, 11, CURRENT_DATE - INTERVAL '7 days', 30.00, 'ACCEPTED', 'FRC-2026-042', 'Banarasi sheer part delivery'),
(38, 14, CURRENT_DATE - INTERVAL '4 days', 90.00, 'ACCEPTED', 'FRC-2026-043', 'Belgian linen first cut approved'),
(39, 5, CURRENT_DATE - INTERVAL '3 days', 40.00, 'ACCEPTED', 'FRC-2026-044', 'Telia Rumal running yardage piece 1'),
(40, 6, CURRENT_DATE - INTERVAL '2 days', 35.00, 'ACCEPTED', 'FRC-2026-045', 'Telia Rumal running yardage piece 1'),
(41, 1, CURRENT_DATE - INTERVAL '1 day', 50.00, 'ACCEPTED', 'FRC-2026-046', 'Bomkai cotton preliminary receipt'),
(45, 8, CURRENT_DATE - INTERVAL '1 day', 60.00, 'ACCEPTED', 'FRC-2026-047', 'Kota Doria preliminary receipt'),

-- Extra Receipts ensuring 50+ total records
(1, 1, CURRENT_DATE - INTERVAL '46 days', 10.00, 'ACCEPTED', 'FRC-2026-048', 'Supplementary sample yardage for customer approval'),
(4, 10, CURRENT_DATE - INTERVAL '39 days', 5.00, 'ACCEPTED', 'FRC-2026-049', 'Swatch sample cut'),
(9, 12, CURRENT_DATE - INTERVAL '29 days', 8.00, 'ACCEPTED', 'FRC-2026-050', 'Exhibition showcase panel piece'),
(17, 5, CURRENT_DATE - INTERVAL '18 days', 10.00, 'ACCEPTED', 'FRC-2026-051', 'Advance trial piece'),
(20, 7, CURRENT_DATE - INTERVAL '13 days', 12.00, 'ACCEPTED', 'FRC-2026-052', 'Display cut for master register'),
(22, 23, CURRENT_DATE - INTERVAL '10 days', 5.00, 'ACCEPTED', 'FRC-2026-053', 'Sample swatch piece'),
(26, 18, CURRENT_DATE - INTERVAL '20 days', 10.00, 'ACCEPTED', 'FRC-2026-054', 'Initial trial weave inspection'),
(27, 19, CURRENT_DATE - INTERVAL '18 days', 15.00, 'ACCEPTED', 'FRC-2026-055', 'Trial piece acceptance'),
(36, 10, CURRENT_DATE - INTERVAL '12 days', 10.00, 'ACCEPTED', 'FRC-2026-056', 'Trial brocade swatch piece');

-- ----------------------------------------------------------------------------
-- 9. SEED PAYMENTS (46 Wage Disbursements and Pending Ledger Records)
-- ----------------------------------------------------------------------------
INSERT INTO payments (member_id, order_id, payment_date, amount, payment_reference, payment_status, payment_mode) VALUES
-- Fully Paid Members for Completed Orders (Scenario 7)
(1, 1, CURRENT_DATE - INTERVAL '40 days', 28500.00, 'PAY-2026-001', 'PAID', 'BANK_TRANSFER'),
(2, 1, CURRENT_DATE - INTERVAL '40 days', 26400.00, 'PAY-2026-002', 'PAID', 'BANK_TRANSFER'),
(3, 1, CURRENT_DATE - INTERVAL '39 days', 33000.00, 'PAY-2026-003', 'PAID', 'BANK_TRANSFER'),
(10, 2, CURRENT_DATE - INTERVAL '34 days', 55000.00, 'PAY-2026-004', 'PAID', 'BANK_TRANSFER'),
(11, 2, CURRENT_DATE - INTERVAL '34 days', 28000.00, 'PAY-2026-005', 'PAID', 'BANK_TRANSFER'),
(3, 3, CURRENT_DATE - INTERVAL '29 days', 24500.00, 'PAY-2026-006', 'PAID', 'BANK_TRANSFER'),
(4, 3, CURRENT_DATE - INTERVAL '29 days', 20000.00, 'PAY-2026-007', 'PAID', 'BANK_TRANSFER'),
(12, 4, CURRENT_DATE - INTERVAL '24 days', 76000.00, 'PAY-2026-008', 'PAID', 'BANK_TRANSFER'),
(13, 4, CURRENT_DATE - INTERVAL '24 days', 38000.00, 'PAY-2026-009', 'PAID', 'BANK_TRANSFER'),
(8, 5, CURRENT_DATE - INTERVAL '19 days', 33000.00, 'PAY-2026-010', 'PAID', 'BANK_TRANSFER'),
(9, 5, CURRENT_DATE - INTERVAL '19 days', 27000.00, 'PAY-2026-011', 'PAID', 'BANK_TRANSFER'),
(1, 6, CURRENT_DATE - INTERVAL '14 days', 35000.00, 'PAY-2026-012', 'PAID', 'BANK_TRANSFER'),
(2, 6, CURRENT_DATE - INTERVAL '14 days', 28000.00, 'PAY-2026-013', 'PAID', 'BANK_TRANSFER'),
(3, 6, CURRENT_DATE - INTERVAL '14 days', 34000.00, 'PAY-2026-014', 'PAID', 'BANK_TRANSFER'),
(5, 7, CURRENT_DATE - INTERVAL '12 days', 42000.00, 'PAY-2026-015', 'PAID', 'BANK_TRANSFER'),
(6, 7, CURRENT_DATE - INTERVAL '12 days', 31500.00, 'PAY-2026-016', 'PAID', 'BANK_TRANSFER'),
(7, 7, CURRENT_DATE - INTERVAL '12 days', 32000.00, 'PAY-2026-017', 'PAID', 'BANK_TRANSFER'),
(7, 8, CURRENT_DATE - INTERVAL '9 days', 26000.00, 'PAY-2026-018', 'PAID', 'BANK_TRANSFER'),
(5, 8, CURRENT_DATE - INTERVAL '9 days', 24000.00, 'PAY-2026-019', 'PAID', 'BANK_TRANSFER'),
(23, 9, CURRENT_DATE - INTERVAL '6 days', 32000.00, 'PAY-2026-020', 'PAID', 'BANK_TRANSFER'),
(24, 9, CURRENT_DATE - INTERVAL '6 days', 28000.00, 'PAY-2026-021', 'PAID', 'BANK_TRANSFER'),
(15, 10, CURRENT_DATE - INTERVAL '3 days', 24000.00, 'PAY-2026-022', 'PAID', 'BANK_TRANSFER'),
(16, 10, CURRENT_DATE - INTERVAL '3 days', 21000.00, 'PAY-2026-023', 'PAID', 'BANK_TRANSFER'),

-- Members with Partial / Pending Payments for Overdue and Active Work (Scenario 6)
(18, 11, CURRENT_DATE - INTERVAL '10 days', 12000.00, 'PAY-2026-024', 'PARTIAL', 'BANK_TRANSFER'),
(18, 11, CURRENT_DATE - INTERVAL '2 days', 8500.00, 'PAY-2026-025', 'PENDING', 'CHEQUE'),
(19, 11, CURRENT_DATE - INTERVAL '8 days', 9000.00, 'PAY-2026-026', 'PARTIAL', 'BANK_TRANSFER'),
(19, 11, CURRENT_DATE - INTERVAL '1 day', 6500.00, 'PAY-2026-027', 'PENDING', 'BANK_TRANSFER'),
(1, 12, CURRENT_DATE - INTERVAL '7 days', 15000.00, 'PAY-2026-028', 'PARTIAL', 'BANK_TRANSFER'),
(1, 12, CURRENT_DATE, 12000.00, 'PAY-2026-029', 'PENDING', 'BANK_TRANSFER'),
(4, 12, CURRENT_DATE - INTERVAL '5 days', 10000.00, 'PAY-2026-030', 'PARTIAL', 'BANK_TRANSFER'),
(4, 12, CURRENT_DATE, 8000.00, 'PAY-2026-031', 'PENDING', 'BANK_TRANSFER'),
(2, 12, CURRENT_DATE - INTERVAL '6 days', 8000.00, 'PAY-2026-032', 'PARTIAL', 'BANK_TRANSFER'),
(2, 12, CURRENT_DATE, 7500.00, 'PAY-2026-033', 'PENDING', 'BANK_TRANSFER'),
(15, 13, CURRENT_DATE - INTERVAL '4 days', 11000.00, 'PAY-2026-034', 'PARTIAL', 'BANK_TRANSFER'),
(15, 13, CURRENT_DATE, 9500.00, 'PAY-2026-035', 'PENDING', 'BANK_TRANSFER'),
(17, 13, CURRENT_DATE - INTERVAL '3 days', 8000.00, 'PAY-2026-036', 'PARTIAL', 'BANK_TRANSFER'),
(17, 13, CURRENT_DATE, 7000.00, 'PAY-2026-037', 'PENDING', 'BANK_TRANSFER'),
(21, 14, CURRENT_DATE - INTERVAL '10 days', 18000.00, 'PAY-2026-038', 'PARTIAL', 'BANK_TRANSFER'),
(21, 14, CURRENT_DATE, 14000.00, 'PAY-2026-039', 'PENDING', 'CHEQUE'),
(22, 14, CURRENT_DATE - INTERVAL '9 days', 15000.00, 'PAY-2026-040', 'PARTIAL', 'BANK_TRANSFER'),
(22, 14, CURRENT_DATE, 11000.00, 'PAY-2026-041', 'PENDING', 'BANK_TRANSFER'),
(10, 15, CURRENT_DATE - INTERVAL '5 days', 25000.00, 'PAY-2026-042', 'PARTIAL', 'BANK_TRANSFER'),
(10, 15, CURRENT_DATE, 22000.00, 'PAY-2026-043', 'PENDING', 'BANK_TRANSFER'),
(11, 15, CURRENT_DATE - INTERVAL '4 days', 16000.00, 'PAY-2026-044', 'PARTIAL', 'BANK_TRANSFER'),
(11, 15, CURRENT_DATE, 14000.00, 'PAY-2026-045', 'PENDING', 'BANK_TRANSFER'),
(14, 16, CURRENT_DATE, 18000.00, 'PAY-2026-046', 'PENDING', 'BANK_TRANSFER');
