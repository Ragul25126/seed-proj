-- ==============================================================================
-- Migration: Create `people` table for the CMS People module (/admin/dashboard/people)
-- Run once in Supabase Dashboard -> SQL Editor. Safe to re-run (idempotent).
--
-- Access model (same as other CMS tables):
--   * Public (anon) may SELECT, so the public /people page can read.
--   * No INSERT/UPDATE/DELETE policies: all writes go through server actions that
--     call verifyAdmin() and then use the service_role client (bypasses RLS).
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.people (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE,
  name TEXT NOT NULL,
  designation TEXT NOT NULL,
  department TEXT,
  photo TEXT,
  bio TEXT,
  linkedin TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_people_display_order
  ON public.people (display_order ASC, created_at ASC);

ALTER TABLE public.people ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read people" ON public.people;
CREATE POLICY "Allow public read people"
  ON public.people FOR SELECT
  TO anon, authenticated
  USING (true);

REVOKE ALL ON TABLE public.people FROM anon, authenticated;
GRANT SELECT ON TABLE public.people TO anon, authenticated;
GRANT ALL ON TABLE public.people TO service_role;

-- Seed the 58 existing team members from src/data/people.ts (exact order).
-- ON CONFLICT keeps any edits already made in the CMS if this is re-run.
INSERT INTO public.people (slug, name, designation, department, photo, bio, linkedin, display_order)
VALUES
  ('sanu-mathew', 'Sanu Mathew', 'Founder & Managing Director', 'Management', '/images/image copy 2.png', '35 years'' experience in Building Services Design, Site Supervision and Project Management of Electric and Power Systems. As one of the founders of the firm, Sanu continues to inspire the team with his passion for excellence and keenness for sustainable design.', 'https://www.linkedin.com/in/sanum/', 1),
  ('gurpreet-singh-maini', 'Gurpreet Singh Maini', 'Managing Partner', 'Management', '/images/image.png', 'With over 25 years of experience in the real estate sector, he has successfully led high-performing teams, improved operational efficiency and delivered engineering solutions for multimillion-dollar real estate projects. His expertise includes project planning, execution, resource optimisation and driving productivity while maintaining quality and efficiency.', 'https://www.linkedin.com/in/gurpreetmaini/', 2),
  ('paul-priddy', 'Paul Priddy', 'Construction Director', 'Management', '/images/image copy.png', 'With 34 years of experience in MEP and infrastructure project delivery, including 26 years in the UAE, KSA, Qatar, Indonesia and the Philippines he brings expertise in leading major developments from design through construction, commissioning and handover. His strengths include design management, value engineering, contract administration, construction and project management, stakeholder coordination, with a focus on safety, quality, cost control and timely delivery. His portfolio spans high rise residential, commercial, hospitality, mixed use, retail, master planned villa communities and infrastructure projects.', 'https://www.linkedin.com/in/paul-priddy-ieng-mcibse-mashrae-b2468a24/', 3),
  ('aneesh-kumar', 'Aneesh Kumar', 'Head of Electrical Engineering', 'Electrical Design Engineers', '/images/image copy 3.png', 'With over 24 years’ experience in building services engineering, he specialises in electrical design, technical leadership and project management. He leads engineering teams and coordinates with clients and stakeholders to ensure technical excellence, regulatory compliance and quality delivery. His focus includes mentoring engineers, strengthening technical capabilities and delivering sustainable, cost-effective engineering solutions.', 'https://www.linkedin.com/in/aneesh-kumar-66424a36/', 4),
  ('abodunrin-aliu', 'Abodunrin Aliu', 'Acoustic Consultant', NULL, '/images/image copy 26.png', 'With 15 years’ experience in acoustics and noise control engineering, he specialises in acoustic design, simulation and project execution. He delivers acoustic solutions tailored to diverse building uses and environmental requirements. His portfolio spans residential, hospitality, religious, educational and corporate facilities, alongside environmental acoustics projects.', 'https://www.linkedin.com/in/abodunrin-aliu-amioa-acoustic-and-vibration-unsw-canberra-3119bb59/', 5),
  ('govind-nair', 'Govind Nair', 'Head – ICT/ELV', NULL, '/images/image copy 28.png', 'With over 25 years’ experience across IT, ELV systems and business operations in the UAE and India, he brings expertise in ICT, structured cabling, security, automation and AV solutions. His strengths include technical and commercial management, project execution, vendor coordination and team leadership, with a portfolio spanning hospitality, residential, commercial, healthcare and retail developments. He combines technical knowledge with operational leadership to deliver integrated technology solutions and support business growth.', 'https://www.linkedin.com/in/govind-nair-3255455/', 6),
  ('jayakumar-kopparampil-aravindaksha', 'Jayakumar Kopparampil Aravindaksha', 'BIM Manager', 'CAD & BIM', '/images/image copy 20.png', 'With over 40+ years of experience in Building Services Engineering, specialising in BIM strategy, implementation, coordination and management across multidisciplinary MEP services. He has proven expertise in leading BIM teams, managing complex projects, establishing BIM standards and workflows, ensuring model quality, technical accuracy, regulatory compliance and seamless multidisciplinary coordination. Passionate about mentoring BIM professionals, enhancing digital capabilities and fostering a culture of collaboration, accountability and continuous improvement.', 'https://www.linkedin.com/company/seed-engineering/', 7),
  ('sreejith-nair', 'Sreejith Nair', 'Senior Associate (Electrical)', NULL, '/images/image copy 37.png', 'With 19 years’ experience in MEP engineering, he specialises in electrical design, estimation, authority approvals, project coordination and construction supervision. His expertise covers power distribution, lighting, emergency power, fire alarm and ELV systems across diverse building sectors. His portfolio spans residential, commercial, hospitality, healthcare, educational and industrial projects across the Middle East, India and Africa.', 'https://www.linkedin.com/company/seed-engineering/', 8),
  ('asma-erhama', 'Asma Erhama', 'Administrative Officer', NULL, '/images/image copy 43.png', NULL, NULL, 9),
  ('khalifa-ali-mal-alshizawi', 'Khalifa Ali Mal Alshizawi', 'PRO', NULL, '/images/image copy 44.png', NULL, NULL, 10),
  ('noura-rabia', 'Noura Rabia', 'Computer Operator', NULL, '/images/image copy 45.png', NULL, NULL, 11),
  ('roudha-mohammed', 'Roudha Mohammed', 'Administrative Officer', NULL, '/images/image copy 46.png', NULL, NULL, 12),
  ('sultan-mohammed', 'Sultan Mohammed', 'Customer Service Clerk', NULL, '/images/image copy 47.png', NULL, NULL, 13),
  ('gerardo-a-duhina', 'Gerardo A Duhina', 'Senior Associate – Mechanical', 'Mechanical Design Engineers', '/images/image copy 9.png', NULL, NULL, 14),
  ('shalu-parambil', 'Shalu Parambil', 'Senior Mechanical Engineer', 'Mechanical Design Engineers', '/images/image copy 14.png', NULL, NULL, 15),
  ('auriff-basha', 'Auriff Basha', 'Senior Mechanical Engineer', 'Mechanical Design Engineers', '/images/image copy 15.png', NULL, NULL, 16),
  ('sushant-karle', 'Sushant Karle', 'Senior Mechanical Design Engineer', 'Mechanical Design Engineers', '/images/image copy 16.png', NULL, NULL, 17),
  ('abdul-nasser', 'Abdul Nasser', 'Senior Mechanical Engineer', NULL, '/images/image copy 40.png', NULL, NULL, 18),
  ('satchidanantham-sridharan', 'Satchidanantham Sridharan', 'Senior Mechanical Engineer', NULL, '/images/image copy 48.png', NULL, NULL, 19),
  ('aneesh-mp', 'Aneesh MP', 'Senior Mechanical Engineer', NULL, '/images/image copy 49.png', NULL, NULL, 20),
  ('abdul-basith', 'Abdul Basith', 'Mechanical Engineer', 'Mechanical Design Engineers', '/images/image copy 7.png', NULL, NULL, 21),
  ('jake-aldwin-danghil', 'Jake Aldwin Danghil', 'Mechanical Engineer', 'Mechanical Design Engineers', '/images/image copy 10.png', NULL, NULL, 22),
  ('md-azeemuddin', 'MD Azeemuddin', 'Mechanical Engineer', 'Mechanical Design Engineers', '/images/image copy 11.png', NULL, NULL, 23),
  ('satyasri-gopisetty', 'Satyasri Gopisetty', 'Mechanical Engineer', 'Mechanical Design Engineers', '/images/image copy 12.png', NULL, NULL, 24),
  ('pramod-kumar-p', 'Pramod Kumar P', 'Mechanical Engineer', NULL, '/images/image copy 50.png', NULL, NULL, 25),
  ('syed-aamer-sohail', 'Syed Aamer Sohail', 'Mechanical Engineer', NULL, '/images/image copy 51.png', NULL, NULL, 26),
  ('aditya-mathew-john', 'Aditya Mathew John', 'Junior Mechanical Engineer', 'Mechanical Design Engineers', '/images/image copy 8.png', NULL, NULL, 27),
  ('shaikh-danish', 'Shaikh Danish', 'Junior Mechanical Engineer', 'Mechanical Design Engineers', '/images/image copy 13.png', NULL, NULL, 28),
  ('ahamed-mohideen', 'Ahamed Mohideen', 'Mechanical Inspector', NULL, '/images/image copy 41.png', NULL, NULL, 29),
  ('mohammed-keber-haroon-hassan', 'Mohammed Keber Haroon Hassan', 'Mechanical Replacement Inspector', NULL, '/images/image copy 42.png', NULL, NULL, 30),
  ('md-kamran-khan', 'MD Kamran Khan', 'Mechanical Inspector', NULL, '/images/image copy 52.png', NULL, NULL, 31),
  ('arun-krishnan', 'Arun Krishnan', 'Mechanical Inspector', NULL, '/images/image copy 53.png', NULL, NULL, 32),
  ('sohel-bandri', 'Sohel Bandri', 'Senior Electrical Design Engineer', 'Electrical Design Engineers', '/images/image copy 6.png', NULL, NULL, 33),
  ('anil-kumar-tonk', 'Anil Kumar Tonk', 'Senior Associate – Electrical', NULL, '/images/image copy 54.png', NULL, NULL, 34),
  ('muzaffar-hussain-mir', 'Muzaffar Hussain Mir', 'Senior Electrical Engineer', NULL, '/images/image copy 36.png', NULL, NULL, 35),
  ('mohammed-ali-syed', 'Mohammed Ali Syed', 'Senior Electrical Engineer', NULL, '/images/image copy 55.png', NULL, NULL, 36),
  ('jesiya-angeline', 'Jesiya Angeline', 'Electrical Design Engineer', 'Electrical Design Engineers', '/images/image copy 4.png', NULL, NULL, 37),
  ('mohammed-khaleel', 'Mohammed Khaleel', 'Electrical Design Engineer', 'Electrical Design Engineers', '/images/image copy 5.png', NULL, NULL, 38),
  ('anaswara-george', 'Anaswara George', 'Electrical Design Engineer', NULL, '/images/image copy 27.png', NULL, NULL, 39),
  ('mohamed-yahia-el-shikh', 'Mohamed Yahia El Shikh', 'Electrical Inspector', NULL, '/images/image copy 38.png', NULL, NULL, 40),
  ('sojan-ps', 'Sojan PS', 'Electrical Inspector', NULL, '/images/image copy 39.png', NULL, NULL, 41),
  ('arun-kumar-verma', 'Arun Kumar Verma', 'Electrical Inspector', NULL, '/images/image copy 56.png', NULL, NULL, 42),
  ('muhayar-meerasha', 'Muhayar Meerasha', 'Electrical Inspector', NULL, '/images/image copy 57.png', NULL, NULL, 43),
  ('biju-bhadran', 'Biju Bhadran', 'Assistant BIM Manager / Coordinator', 'CAD & BIM', '/images/image copy 18.png', NULL, NULL, 44),
  ('arunraj-s', 'Arunraj S', 'BIM Coordinator', 'CAD & BIM', '/images/image copy 17.png', NULL, NULL, 45),
  ('eldose-achan-kunju', 'Eldose Achan Kunju', 'Mechanical CAD', 'CAD & BIM', '/images/image copy 19.png', NULL, NULL, 46),
  ('praveen-c-p', 'Praveen C P', 'Mechanical Draftsman', 'CAD & BIM', '/images/image copy 21.png', NULL, NULL, 47),
  ('rajesh-ramachandran-pillai', 'Rajesh Ramachandran Pillai', 'Mechanical Revit', 'CAD & BIM', '/images/image copy 22.png', NULL, NULL, 48),
  ('rakesh-dhalsamant', 'Rakesh Dhalsamant', 'Mechanical BIM Modeller', 'CAD & BIM', '/images/image copy 23.png', NULL, NULL, 49),
  ('shivani-s', 'Shivani S', 'Junior BIM Electrical Engineer', 'CAD & BIM', '/images/image copy 24.png', NULL, NULL, 50),
  ('thirusangu-k', 'Thirusangu K', 'Mechanical Draughtsman', 'CAD & BIM', '/images/image copy 25.png', NULL, NULL, 51),
  ('nisha-shameer', 'Nisha Shameer', 'Lead – MEP Interiors', NULL, '/images/image copy 29.png', NULL, NULL, 52),
  ('athira-joseph', 'Athira Joseph', 'Accounts Assistant', NULL, '/images/image copy 30.png', NULL, NULL, 53),
  ('eliza-babu', 'Eliza Babu', 'Secretary', NULL, '/images/image copy 31.png', NULL, NULL, 54),
  ('ira-bituin-dayrit', 'Ira Bituin Dayrit', 'Bids & Operation Assistant', NULL, '/images/image copy 32.png', NULL, NULL, 55),
  ('trissa-mathew', 'Trissa Mathew', 'Marketing Assistant', NULL, '/images/image copy 33.png', NULL, NULL, 56),
  ('edward-mawanda', 'Edward Mawanda', 'Office Assistant', NULL, '/images/image copy 34.png', NULL, NULL, 57),
  ('shoaib-jan-bismillah-jan', 'Shoaib Jan Bismillah Jan', 'Driver', NULL, '/images/image copy 35.png', NULL, NULL, 58)
ON CONFLICT (slug) DO NOTHING;

COMMIT;

NOTIFY pgrst, 'reload schema';
