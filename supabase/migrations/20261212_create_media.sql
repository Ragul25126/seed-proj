-- ==============================================================================
-- Migration: Media CMS (/admin/dashboard/media) for the public Media page (/blog)
-- Run once in Supabase Dashboard -> SQL Editor. Safe to re-run (idempotent).
--
--   media_items  : "In the Media" + "Industry Recognition" cards and /blog/[slug] pages
--   award_groups : "Award-winning engineering excellence" cards (entries as JSONB)
--
-- Access model (same as `people`): public SELECT only; all writes go through
-- verifyAdmin() server actions using the service_role client (bypasses RLS).
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.media_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  section TEXT NOT NULL CHECK (section IN ('media', 'recognition')),
  title TEXT NOT NULL,
  category TEXT,
  summary TEXT NOT NULL DEFAULT '',
  excerpt TEXT,
  content TEXT NOT NULL DEFAULT '',
  published_on DATE NOT NULL DEFAULT CURRENT_DATE,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_media_items_section_order
  ON public.media_items (section, display_order ASC, created_at ASC);

CREATE TABLE IF NOT EXISTS public.award_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization TEXT NOT NULL,
  entries JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_award_groups_order
  ON public.award_groups (display_order ASC, created_at ASC);

ALTER TABLE public.media_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.award_groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read media items" ON public.media_items;
CREATE POLICY "Allow public read media items"
  ON public.media_items FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow public read award groups" ON public.award_groups;
CREATE POLICY "Allow public read award groups"
  ON public.award_groups FOR SELECT TO anon, authenticated USING (true);

REVOKE ALL ON TABLE public.media_items FROM anon, authenticated;
REVOKE ALL ON TABLE public.award_groups FROM anon, authenticated;
GRANT SELECT ON TABLE public.media_items TO anon, authenticated;
GRANT SELECT ON TABLE public.award_groups TO anon, authenticated;
GRANT ALL ON TABLE public.media_items TO service_role;
GRANT ALL ON TABLE public.award_groups TO service_role;

-- Seed: everything /blog showed before the CMS (exact text, dates, images, order).
-- ON CONFLICT keeps any edits already made in the CMS if this is re-run.
INSERT INTO public.media_items
  (slug, section, title, category, summary, excerpt, content, published_on, images, display_order)
VALUES
  ('seed-engineering-latest-news', 'media', 'SEED Engineering Featured in the Top MEP Consultants Powerlist 2026', 'MEDIA COVERAGE', 'SEED Engineering has been featured in MEP Middle East’s Top MEP Consultants Powerlist 2026, recognising the firm’s presence and contribution to the region’s MEP engineering industry.', 'Read the latest updates and media coverage featuring SEED Engineering.', 'SEED Engineering has been featured in MEP Middle East’s Top MEP Consultants Powerlist 2026, recognising the firm’s presence and contribution to the region’s MEP engineering industry.', '2026-08-06', '["/projects/news-seed-media-profile.webp"]'::jsonb, 1),
  ('sustainable-mep-solutions-wasl-tower', 'media', 'SEED Engineering Consultants Sustainable MEP Solutions for Wasl Tower', 'Media Coverage', 'Shaping landmark skylines, the company stands for building energy-efficient projects. SEED is a global engineering services firm in operation for almost two decades...', NULL, 'Shaping landmark skylines, the company stands for building energy-efficient projects SEED is a global engineering services firm in operation for almost two decades. It is a boutique MEP (Mechanical, Electrical and Plumbing) consultancy company providing sustainable design solutions and supervision of landmark projects in the Middle East, Central Asia, Africa and the Indian subcontinent. Wasl Tower, a mixed-use 302 metres tall building consisting of two basements, a ground level and 64 floors of offices, a Mandarin Hotel and high-end residential apartments on Sheikh Zayed Road, Dubai, is a significant addition to the project portfolio of SEED, which has provided the complete MEP design and supervision for it, recognising one of the region''s most technically ambitious and award-winning developments.

"We have been involved in the MEP design and supervision from Day 1 of the Wasl Tower project with 7 engineers engaged in constant supervision. We were first appointed for this by Werner Sobek the lead engineering consultant and UN Studio, the lead architectural design consultant of the Wasl Tower. They chose SEED after coming to know of us through a couple of high-rise building projects that we had done especially a super high-rise 89 storied building in India. We are now doing a couple of other projects also with Werner Sobek and UN Studio. We have all worked to make the top-notch Wasl Tower the most energy-efficient building of its magnitude," informs Sanu Mathew, Founder & Managing Director of SEED. 

Even at the pre-concept stage of the Wasl Tower, design modelling for optimum energy efficiency was stringently done before being followed in the construction. The energy efficiency measures incorporated in the tower include the ceramic fins façade, solar photo-integrated panels, solar thermal panels, lighting controls, District Cooling (DC) system etc. Solar thermal panels in levels 15, 39 and the roof, facilitate hot water access, while bronze-coated reflective glazing offers extremely effective thermal performance, which together with the ceramic fins lowers cooling loads thereby reducing overall energy consumption. Passive facade design and lighting controls combine to reduce perimeter zone lighting energy. An integrating heat pump system further contributes to largely reducing power consumption and the carbon footprint of the tower. The area in which the tower stands did not have District Cooling and SEED had to work along with the DC Utility provider to route that system from the nearest DC plant to cool the tower in the most energy-efficient way. 

SEED ensured the best sustainable solutions for the project, including sophisticated lighting controls, energy-efficient solutions for HVAC systems, scalable solutions for plumbing layout design, piping and allied services with a focus on efficiency and longevity. 

"SEED stands for Sustainable Energy Efficient Design and is built on designing for sustainability and energy efficiency; lending management and advisory services to all our projects, in more than 18 countries around the world. In Wasl Tower, which is the most prestigious and challenging project we have carried out to date, we faced enormous challenges on site, especially in narrow spaces for installing cables, ducts, pipes, and other elements necessary for our work and its smooth functioning. Indeed, the Wasl Tower project has enhanced our reputation immensely," affirms Mathew.

For any project in Dubai, there is a one-year defect liability period wherein the MEP consultant needs to be involved. SEED will certainly be involved post-handover of the tower for a year and then later on if Wasl wants to extend it. During the one-year period if any problem with MEP arises, it will be corrected in liaison with the supplier, contractor and SEED. All solutions will naturally continue to be sustainable in keeping with SEED’s philosophy of Design, integration and Sustaining and the Wasl promise of renewable, sustainable energy efficient building.

"Sustainable buildings and towers like the Wasl Tower are set to become the norm in the future. UAE is committed to COP 28 and the world is moving in the right direction towards energy efficiency and conservation of the environment. When we as SEED began operations 20 years ago, we had to strive hard to convince people about sustainable measures, equipment and methods of building especially because the cost of alternative energy sources was high. But now attitudes towards the same have drastically changed. It is cheaper and the awareness about energy efficiency is widespread. Moreover, the end users are informed buyers," remarks Mathew. 

Wasl is one of the largest developers in the region and has positively added value to SEED enabling the company to work with leading developers around the world. The MEP design and sustainable solutions for Wasl have resulted in SEED doing more than Seven towers, all of which are above 65 floors high, around the Business Bay, Downtown and other areas in Dubai. SEED is active in other regions of the world and has running projects, in India, Saudi Arabia, Bahrain, Tanzania, Zanzibar, Uganda, Ethiopia and Georgia, including highly optimised engineering solutions of different scales across sectors such as Hospitality, Residential, Commercial, Education, Healthcare & Retail sectors.', '2022-07-24', '["/blog/wasl-tower-article.png"]'::jsonb, 2),
  ('east-africa-improves-ease-of-doing-business-2022', 'media', '2022 Review: East Africa improves ease of doing business', 'Media Coverage', 'Investment opportunities in East Africa are paving financial growth.', NULL, 'Investment opportunities in East Africa are paving financial growth. As regional markets mature and infrastructure development accelerates, East Africa continues to strengthen its economic framework and ease of doing business.

SEED Engineering Consultants has been actively engaged across key East African markets including Tanzania, Zanzibar, Uganda, and Ethiopia, delivering sustainable MEP design and high-performance engineering solutions for commercial, hospitality, and residential developments.

With expanding investment landscapes and commitment to sustainable infrastructure, East Africa presents immense potential for renewable energy integration, energy-efficient building systems, and long-term economic growth.', '2022-12-15', '["/blog/east-africa-wind.png"]'::jsonb, 3),
  ('delivering-efficiency-in-conversation-with-sanu-mathew', 'media', 'Delivering Efficiency: In conversation with Sanu Mathew', 'MEDIA COVERAGE', 'Headquartered in Dubai, with design offices in Singapore, Bangalore, and Kochi is SEED Engineering Consultants, delivering efficient engineering solutions in the Building Services Industry.', NULL, 'Headquartered in Dubai, with design offices in Singapore, Bangalore, and Kochi is SEED Engineering Consultants, delivering efficient engineering solutions in the Building Services Industry. With its exemplary expertise and fourteen years of experience, the company seamlessly provides international design standards services at a competitive rate. Having in-house personnel of more than 85 experienced professionals, SEED caters to its esteemed clients with sustainable design. It is consistently striving hard and making sure that the services adhere to QA/QC procedures and are accredited to ISO 9001 standard since its inception.

SEED’s constant efforts and focus on quality in design and deliverables has helped it to secure landmark projects in the Middle-East, Africa and the Indian sub-continent. The company has also gained success in the hospitality sector with a lot of prestigious projects.

Meet the Dynamic Persona

Sanu Mathew is the Co-Founder and Managing Director of SEED Engineering Consultants. He is an Electrical engineering graduate with over 35 years of experience in Building Services Design, Site Supervision and Project Management of High- & Low-Voltage Power Systems. He is one of the lead designers in the team and has experience in design & supervision of engineering services systems for Airport, Utilities, Commercial, Residential, Retail, Hotels, School, Hospital and Infrastructure Planning projects. Sanu persistently encourages the team with his passion for excellence and keenness for sustainable design.

Groundbreaking Products and Services

“Seed’s core principle is to integrate sustainability and energy-efficient design in its products and services from the concept stage itself.” SEED offers a curated set of comprehensive MEP which generally includes Plumbing, Fire Fighting, Fire Protection, Electrical, HVAC, Networking (Telecom / Data / Structural Cabling / ELV), BMS, CCTV and Lighting design. The company prominently designs exclusive products for Vertical Transportation, Gas Bank, Irrigation, Solar works, Bio digester, STP, WTP / RO etc.

It provides Green Building Accreditation services like EDGE, LEED, IGBC, GRIHA, etc. The company also delivers ELV system design services, Specialist lighting, Audio Visual – IT and Acoustic consultancy.

The Success Story

As Peter Senge rightly said “Seeds do not contain the resources needed to grow a tree. These must come from the medium or environment within which the seed grows. But the seed does provide something that is crucial: A place where the whole of the tree starts to form. As resources such as water and nutrients are drawn in, the seed organizes the process that generates growth. In a sense, the seed is a gateway through which the future possibility of the living tree emerges.” Similarly, it was not an easy task for SEED to outshine the existing competitors and withstand the market complexities during its initial stage. But, the experience of the Directorial board helped the company to address the client needs and convert every challenge into opportunity in order to climb the stairways of success. With a vision to bridge the gap in the field of Building Engineering and to positively impact the various parameters related to the design of MEP Engineering Services, SEED established itself as a one-of-its-kind brand. Also, the hard work, experience and perseverance of the project team during those initial budding years drove way to the future possibilities.

Apart from this, the mantra which has helped the company to prosper over the years and create a niche in its sector is:

Design– Every engineer at SEED is empowered to consider the smallest of details and their respective impacts at this level.

Integrate– This step influences the efficiency and economics of operation in the project. Promoting a blend of technology, keen observation and human experience enables seamless integration of each service into the system.

Sustain– At this level the company strives to transcend industry expectations by planning systems and technologies to last the test of time with a sole purpose to promote durability and sustainability in a project.

Today, the company is amongst the leading and trustworthy enterprises in its sector, providing tailored services which are successfully quenching customer requirements.

A Unique Consultancy

SEED is on a mission to offer deep technical insights to satisfy the owner, operator, and the customer underlining three key aspects of any project including:

COMFORT– The company manages the operations, using global standards of Ventilation and Thermal comfort along with the flexible and adaptable design.

CAPEX– The company offers financial analysis to facilitate informed CAPEX decision-making ideally classified or ordered according to capital outlay and ROI criteria along with improved care and long-term cost savings.

OPEX– SEED believes that energy savings of twenty percent (or greater) can be achieved through a technical review of plant equipment and operations and resulting implementation of energy conservation measures (ECMs).

Consistently Motivating Workforce is the Forte

“Continuous professional development is considered key at SEED”

At SEED, professional development program is offered to the employees in various capacities. This program infuses excellence in oneself and establishes a big picture for the organization and employees with efficient people management skills. It also augments with comprehensive case studies, psychometric tests, and various exercises as well as outdoor and indoor activities.

The company is continuously engaging its employees in various coaching programs and encourages them to participate in the competitions. The next step would be creating an intranet where the staff can interact and share information with each other which can pave a pathway for e-Learning.

Futuristic Vision

SEED has witnessed steady growth to its African business. As a strategy to support this demand and to work more efficiently with our partners a new office is going to be launched in ‘Dar es Salaam’. It is the economic center and a former capital of Tanzania. And as a part of its growth planning in the national market SEED will also establish an office in Mumbai.

Apart from Growing the business, SEED recognizes its Academic & Social responsibility. SEED has launched a training academy for young engineers and students. ‘SEED ACADEMY’ is one of its kind initiatives to inculcate the budding engineers, architects and technicians with the zeal to conquer the knowledge and understanding which lies in the multifaceted Building Services Industry. As part of the CSR initiative this institute imparts free training and scholarships to needy students to establish a successful career in engineering and built environment fields.

SEED has committed to various CSR initiatives like DFWAC (Dubai Foundation for Women & Children), Pain & Palliative Care Units, Kerala and supporting Labor Camps in Dubai. This year we will be taking on initiatives which focus on empowering the underprivileged children from at risk communities. We will focus on education and nutrition. We recognize the future of this world is children, Health, education and safety are the pillars on which these children will rise and be successful. The company’s vision for 2030 is:

- Create an accessible, comfortable, healthy and safe place for all users outdoors as well as indoors.

- Create a sustainable urban environment that minimizes water usage and waste production, utilizes architectural and landscape treatments to reduce power demands and encourage alternative means of transport.

- Use open spaces, landscape and light to create a sense of place, comfort and safety for users.', '2022-07-24', '["/blog/sanu-mathew-media-coverage.png"]'::jsonb, 4),
  ('sanu-mathew-executive-of-the-year', 'recognition', 'Sanu Mathew | Honourable Achievement for Executive of the Year', 'Awards & Recognition', 'A proud milestone for SEED Engineering. Our Managing Director, Sanu Mathew, was recognised with the Honourable Achievement for Executive of the Year – Male at the Middle East Consultant Awards 2025.', NULL, 'A proud milestone for SEED Engineering. Our Managing Director, Sanu Mathew, was recognised with the Honourable Achievement for Executive of the Year – Male at the Middle East Consultant Awards 2025.

For over two decades, Sanu has led SEED with focus and intent - guiding our growth across the Gulf, India and East Africa, and building a consultancy grounded in technical rigour, sustainable thinking and long-term value.

This recognition is an encouragement for us to keep pushing forward: continuing to raise standards, investing in our people, and delivering engineering that is purposeful, responsible and built to last.

We extend our sincere thanks to our clients, partners and the entire SEED team for the trust and support that make achievements like this possible.', '2025-12-09', '["/projects/news-sanu-mathew-award.webp"]'::jsonb, 1),
  ('st-regis-branded-residences-honourable-achievement', 'recognition', 'St. Regis Branded Residences | Honourable Achievement', 'Awards & Recognition', 'At the 16th Big Project Middle East Awards 2026, The St. Regis Branded Residences received an Honourable Achievement in the Project of the Year – Residential category.', NULL, 'At the 16th Big Project Middle East Awards 2026, The St. Regis Branded Residences received an Honourable Achievement in the Project of the Year – Residential category.

This recognition reflects the project’s excellence in delivering premium residential living through a balanced integration of architectural design and high-performance MEP systems.

SEED Engineering Consultants is proud to have contributed as the MEP Consultant, working alongside SAAS Properties, BSBG - Brewer Smith Brewer Group and Squire & Partners on this distinguished development.

This award highlights our commitment to delivering technically robust, efficient and sustainable solutions for high-end residential projects.', '2026-02-11', '["/projects/news-st-regis-award.webp"]'::jsonb, 2),
  ('wasl-tower-mep-project-of-the-year', 'recognition', 'Wasl Tower | MEP Project of the Year', 'Awards & Recognition', 'At the 16th Big Project Middle East Awards 2026, SEED Engineering Consultants was honoured with the MEP Project of the Year award for Wasl Tower.', NULL, 'At the 16th Big Project Middle East Awards 2026, SEED Engineering Consultants was honoured with the MEP Project of the Year award for Wasl Tower.

At 302m, Wasl Tower is one of Dubai’s most complex mixed-use developments, integrating offices, residences and a 5-star Mandarin Oriental hotel within a highly intricate architectural form.

Designed by UNS for Wasl Group and working with world-class structural and facade consultant Werner Sobek, the tower’s distinctive twist introduced significant structural challenges. Extensive cross beams and steel girders required precise coordination to deliver MEP systems across the building’s 150,000 sqm footprint.

Advanced facade shading and glazing strategies were implemented to control heat gain, with HVAC systems modelled to respond dynamically to shifting sun angles across the rotating geometry.

SEED Engineering Consultants delivered complete MEP design, fire engineering and site supervision for the project.

This award reinforces our commitment to delivering innovative, high-performance engineering solutions for landmark developments.', '2026-02-11', '["/projects/news-wasl-tower-award.webp"]'::jsonb, 3),
  ('wasl-tower-mixed-use-project-of-the-year', 'recognition', 'Wasl Tower | Mixed-Use Project of the Year', 'Awards & Recognition', 'At the Construction Week Middle East Awards 2026, SEED Engineering Consultants was honoured with the Mixed-Use Project of the Year award for Wasl Tower.', NULL, 'At the Construction Week Middle East Awards 2026, held on 19 November at JW Marriott Marquis Dubai, Wasl Tower won the Mixed-Use Project of the Year award.

This recognition reflects the successful integration of architectural innovation and advanced engineering within the 302-metre mixed-use development.

SEED Engineering Consultants is proud to have delivered MEP design and site supervision services, working alongside Wasl Group, UNStudio and Werner Sobek.

This achievement reinforces our commitment to engineering excellence and sustainable building solutions.', '2026-11-19', '["/images/industry-recognition/wasl-tower-award.png","/images/construction-week-awards-2026-wasl-tower.png"]'::jsonb, 4)
ON CONFLICT (slug) DO NOTHING;

-- Award group cards are seeded only into an empty table, so re-running never duplicates them.
INSERT INTO public.award_groups (organization, entries, display_order)
SELECT v.organization, v.entries, v.display_order
FROM (VALUES
  ('Big Project Middle East Awards 2026', '[{"category":"MEP Project of the Year","details":"Winner – Wasl Tower"},{"category":"Project of the Year (Residential)","details":"Honourable Achievement – The St. Regis Branded Residences"}]'::jsonb, 1),
  ('ISHRAE UAE MEERA Awards', '[{"category":"2026 – MEP Project of the Year","details":"Highly Commended – Hilton & Holiday Inn"},{"category":"2025 – Project of the Year","details":"Highly Commended – Wasl Tower"}]'::jsonb, 2),
  ('MEP Middle East Awards 2026', '[{"category":"Mechanical Project of the Year","details":"Highly Commended – Wasl Tower"}]'::jsonb, 3),
  ('Middle East Consultant Awards 2025', '[{"category":"Executive of the Year – Male","details":"Honourable Achievement – Sanu Mathew"}]'::jsonb, 4),
  ('Construction Week Awards 2026', '[{"category":"Mixed use project of the year","details":"Winner - wasl Tower"}]'::jsonb, 5)
) AS v(organization, entries, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.award_groups);

COMMIT;

NOTIFY pgrst, 'reload schema';
