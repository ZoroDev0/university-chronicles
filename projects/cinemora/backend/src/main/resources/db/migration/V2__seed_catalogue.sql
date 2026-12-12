-- CINEMORA demo catalogue.
-- Poster/backdrop images: The Movie Database (TMDB) image CDN, used for non-commercial educational purposes
-- with attribution (see README). Every path below was checked to resolve to the correct title.
-- Playback media: open-licensed Blender Foundation films (Big Buck Bunny, Sintel, Tears of Steel) served from
-- public HLS test endpoints. These are DEMO streams; the commercial films themselves are not streamed.

INSERT INTO genres (name, slug) VALUES
 ('Action', 'action'), ('Adventure', 'adventure'), ('Animation', 'animation'), ('Comedy', 'comedy'),
 ('Crime', 'crime'), ('Drama', 'drama'), ('Family', 'family'), ('Fantasy', 'fantasy'), ('Horror', 'horror'),
 ('Mystery', 'mystery'), ('Romance', 'romance'), ('Sci-Fi', 'sci-fi'), ('Thriller', 'thriller'),
 ('Music', 'music'), ('History', 'history');

INSERT INTO movies (title, description, release_year, duration_minutes, rating, poster_url, backdrop_url, trailer_url, video_url,
                    language, content_rating, director, cast_members, themes, mood, featured, trending, popularity, created_at) VALUES
('Interstellar',
 'With Earth''s farmland failing, a former NASA pilot leaves his children behind to lead a mission through a wormhole near Saturn, searching for a new home for humanity while time slips away differently for those he left behind.',
 2014, 169, 8.7, 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', 'https://image.tmdb.org/t/p/w1280/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
 'English', 'PG-13', 'Christopher Nolan', 'Matthew McConaughey, Anne Hathaway, Jessica Chastain, Michael Caine',
 'space exploration, wormholes, time dilation, father-daughter love, survival of humanity, sacrifice', 'epic, emotional, awe-inspiring, hopeful',
 TRUE, TRUE, 98, '2026-01-02 10:00:00'),
('Inception',
 'A thief who steals secrets from inside people''s dreams is offered a chance at redemption: plant an idea in a target''s mind. The job pulls his team through layered dreamscapes while his own grief threatens to sabotage them.',
 2010, 148, 8.8, 'https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg', 'https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg',
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://test-streams.mux.dev/tos_ismc/main.m3u8',
 'English', 'PG-13', 'Christopher Nolan', 'Leonardo DiCaprio, Joseph Gordon-Levitt, Elliot Page, Tom Hardy',
 'dreams, heist, grief, guilt, reality versus illusion', 'mind-bending, tense, cerebral, stylish',
 FALSE, TRUE, 95, '2026-01-03 10:00:00'),
('The Dark Knight',
 'Batman, Commissioner Gordon and District Attorney Harvey Dent unite to dismantle organised crime in Gotham, until an anarchic criminal known as the Joker forces each of them to choose between their principles and the city.',
 2008, 152, 9.0, 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg', 'https://image.tmdb.org/t/p/w1280/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
 'English', 'PG-13', 'Christopher Nolan', 'Christian Bale, Heath Ledger, Aaron Eckhart, Gary Oldman',
 'superhero, chaos versus order, heroism, moral compromise, corruption', 'dark, intense, gripping',
 TRUE, TRUE, 97, '2026-01-04 10:00:00'),
('The Matrix',
 'A hacker discovers that the world he knows is a simulation built by machines to pacify humanity. Recruited by a band of rebels, he learns to bend the rules of the system and may be the one destined to free everyone.',
 1999, 136, 8.7, 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg', 'https://image.tmdb.org/t/p/w1280/fNG7i7RqMErkcqhohV2a6cV1Ehy.jpg',
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
 'English', 'R', 'Lana Wachowski, Lilly Wachowski', 'Keanu Reeves, Laurence Fishburne, Carrie-Anne Moss, Hugo Weaving',
 'simulated reality, artificial intelligence, the chosen one, rebellion against machines, awakening', 'stylish, thrilling, philosophical',
 FALSE, FALSE, 90, '2026-01-05 10:00:00'),
('Fight Club',
 'An insomniac office worker drifting through a consumerist life meets a charismatic soap salesman. Together they start an underground fight club that grows into something far more dangerous than either intended.',
 1999, 139, 8.8, 'https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg', NULL,
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8',
 'English', 'R', 'David Fincher', 'Brad Pitt, Edward Norton, Helena Bonham Carter',
 'identity, consumerism, masculinity, anarchy, split personality', 'dark, subversive, twisty',
 FALSE, FALSE, 84, '2026-01-06 10:00:00'),
('Pulp Fiction',
 'Two philosophical hitmen, a boxer who refuses to throw a fight, a gangster''s wife and a pair of diner robbers cross paths in a series of interlocking Los Angeles stories told out of order.',
 1994, 154, 8.9, 'https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg', NULL,
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
 'English', 'R', 'Quentin Tarantino', 'John Travolta, Uma Thurman, Samuel L. Jackson, Bruce Willis',
 'redemption, interlocking stories, gangsters, chance, violence', 'witty, gritty, stylish, darkly funny',
 FALSE, FALSE, 86, '2026-01-07 10:00:00'),
('The Shawshank Redemption',
 'Sentenced to life for a crime he did not commit, banker Andy Dufresne quietly endures decades in Shawshank prison. His friendship with fellow inmate Red and his unbreakable hope lead to a deeply satisfying act of freedom.',
 1994, 142, 9.3, 'https://image.tmdb.org/t/p/w500/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg', NULL,
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://test-streams.mux.dev/tos_ismc/main.m3u8',
 'English', 'R', 'Frank Darabont', 'Tim Robbins, Morgan Freeman, Bob Gunton',
 'hope, friendship, wrongful imprisonment, freedom, perseverance', 'emotional, uplifting, inspiring, happy ending',
 FALSE, TRUE, 92, '2026-01-08 10:00:00'),
('Forrest Gump',
 'A kind-hearted man with a simple outlook drifts through decades of American history, from Vietnam to ping-pong diplomacy, while never letting go of his love for his childhood friend Jenny.',
 1994, 142, 8.8, 'https://image.tmdb.org/t/p/w500/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg', NULL,
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
 'English', 'PG-13', 'Robert Zemeckis', 'Tom Hanks, Robin Wright, Gary Sinise, Sally Field',
 'destiny, kindness, lifelong love, American history, innocence', 'heartwarming, emotional, bittersweet, feel-good',
 FALSE, FALSE, 85, '2026-01-09 10:00:00'),
('Gladiator',
 'Betrayed by the jealous heir to the Roman throne, a loyal general loses his family and is sold into slavery. He rises through the arenas as a gladiator, determined to avenge them in front of all of Rome.',
 2000, 155, 8.5, 'https://image.tmdb.org/t/p/w500/ty8TGRuvJLPUmAR1H1nRIsgwvim.jpg', NULL,
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
 'English', 'R', 'Ridley Scott', 'Russell Crowe, Joaquin Phoenix, Connie Nielsen',
 'revenge, honor, betrayal, ancient Rome, freedom', 'epic, intense, rousing',
 FALSE, FALSE, 83, '2026-01-10 10:00:00'),
('Mad Max: Fury Road',
 'In a desert wasteland, the warrior Imperator Furiosa rebels against a tyrant and flees with his captive wives. A haunted drifter named Max is swept into a relentless chase across the sand.',
 2015, 120, 8.1, 'https://image.tmdb.org/t/p/w500/hA2ple9q4qnwxp3hKVNhroipsir.jpg', 'https://image.tmdb.org/t/p/w1280/gqrnQA6Xppdl8vIb2eJc58VC1tW.jpg',
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8',
 'English', 'R', 'George Miller', 'Tom Hardy, Charlize Theron, Nicholas Hoult',
 'survival, liberation, strong female protagonist, post-apocalyptic wasteland, car chase', 'relentless, adrenaline, spectacular',
 FALSE, TRUE, 88, '2026-01-11 10:00:00'),
('Parasite',
 'The struggling Kim family cons their way, one by one, into jobs with the wealthy Park household. Their scheme works perfectly until a secret hidden in the Parks'' house turns the comedy into something much darker.',
 2019, 132, 8.5, 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg', 'https://image.tmdb.org/t/p/w1280/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
 'Korean', 'R', 'Bong Joon Ho', 'Song Kang-ho, Lee Sun-kyun, Cho Yeo-jeong, Choi Woo-shik',
 'class inequality, deception, family, wealth gap', 'darkly comic, suspenseful, shocking',
 FALSE, TRUE, 89, '2026-01-12 10:00:00'),
('Avengers: Endgame',
 'After half of all life is wiped out, the surviving Avengers reunite for one last desperate plan: travel through time, recover the Infinity Stones and undo the devastation, whatever the cost.',
 2019, 181, 8.4, 'https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg', 'https://image.tmdb.org/t/p/w1280/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg',
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://test-streams.mux.dev/tos_ismc/main.m3u8',
 'English', 'PG-13', 'Anthony Russo, Joe Russo', 'Robert Downey Jr., Chris Evans, Scarlett Johansson, Mark Ruffalo',
 'superhero, sacrifice, time travel, teamwork, loss', 'epic, emotional, triumphant',
 FALSE, TRUE, 94, '2026-01-13 10:00:00'),
('Joker',
 'Arthur Fleck, a lonely party clown and aspiring comedian, is repeatedly beaten down by a city that ignores him. As his mental health unravels, he transforms into a symbol of chaos for Gotham''s angry and forgotten.',
 2019, 122, 8.4, 'https://image.tmdb.org/t/p/w500/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg', 'https://image.tmdb.org/t/p/w1280/n6bUvigpRFqSwmPp1m2YADdbRBc.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
 'English', 'R', 'Todd Phillips', 'Joaquin Phoenix, Robert De Niro, Zazie Beetz',
 'mental illness, isolation, societal neglect, descent into violence, character study', 'dark, unsettling, haunting',
 FALSE, FALSE, 82, '2026-01-14 10:00:00'),
('Spirited Away',
 'Ten-year-old Chihiro wanders into a world of spirits where her parents are turned into pigs. To save them she takes a job in a magical bathhouse run by a witch, finding courage and friendship along the way.',
 2001, 125, 8.6, 'https://image.tmdb.org/t/p/w500/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg', 'https://image.tmdb.org/t/p/w1280/bSXfU4dwZyBA1vMmXvejdRXBvuF.jpg',
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
 'Japanese', 'PG', 'Hayao Miyazaki', 'Rumi Hiiragi, Miyu Irino, Mari Natsuki',
 'coming of age, courage, identity, environmentalism, strong female protagonist, spirits', 'magical, whimsical, enchanting, happy ending',
 FALSE, FALSE, 87, '2026-01-15 10:00:00'),
('Dune',
 'Paul Atreides, heir to a noble house, travels with his family to the desert planet Arrakis, the only source of the universe''s most valuable spice. When betrayal strikes, he must flee into the deep desert and its people.',
 2021, 155, 8.0, 'https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg', 'https://image.tmdb.org/t/p/w1280/jYEW5xZkZk2WTrdbMGAPFuBqbDc.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8',
 'English', 'PG-13', 'Denis Villeneuve', 'Timothee Chalamet, Rebecca Ferguson, Oscar Isaac, Zendaya',
 'destiny, empire, ecology, prophecy, desert planet, betrayal', 'epic, atmospheric, grand',
 FALSE, TRUE, 91, '2026-01-16 10:00:00'),
('Dune: Part Two',
 'Paul Atreides joins Chani and the Fremen in a war of revenge against the conspirators who destroyed his family. As visions of a terrible future grow stronger, he must choose between love and the fate of the universe.',
 2024, 166, 8.5, 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg', 'https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
 'English', 'PG-13', 'Denis Villeneuve', 'Timothee Chalamet, Zendaya, Rebecca Ferguson, Austin Butler',
 'revenge, messiah, holy war, love, power, desert planet', 'epic, intense, spectacular',
 TRUE, TRUE, 99, '2026-03-01 10:00:00'),
('Oppenheimer',
 'The story of physicist J. Robert Oppenheimer, who led the Manhattan Project to build the first atomic bomb, and the political storm that later tried to destroy him for doubting what he had created.',
 2023, 180, 8.3, 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg', 'https://image.tmdb.org/t/p/w1280/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://test-streams.mux.dev/tos_ismc/main.m3u8',
 'English', 'R', 'Christopher Nolan', 'Cillian Murphy, Emily Blunt, Robert Downey Jr., Matt Damon',
 'science and morality, guilt, atomic bomb, biography, political persecution', 'intense, cerebral, haunting',
 TRUE, TRUE, 96, '2026-02-20 10:00:00'),
('La La Land',
 'A jazz pianist and an aspiring actress fall in love while chasing their dreams in Los Angeles. As success arrives, they discover that ambition and romance may pull them in different directions.',
 2016, 128, 8.0, 'https://image.tmdb.org/t/p/w500/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg', NULL,
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
 'English', 'PG-13', 'Damien Chazelle', 'Ryan Gosling, Emma Stone, John Legend',
 'dreams versus love, ambition, jazz, musical, Los Angeles', 'romantic, bittersweet, colorful, dreamy',
 FALSE, FALSE, 80, '2026-01-18 10:00:00'),
('Titanic',
 'Aboard the doomed maiden voyage of RMS Titanic, a penniless artist and an engaged young aristocrat fall into a passionate romance that defies the rules of class, just as the ship meets its fate.',
 1997, 194, 7.9, 'https://image.tmdb.org/t/p/w500/9xjZS2rlVxm8SFx8kPC3aIGCOYQ.jpg', NULL,
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
 'English', 'PG-13', 'James Cameron', 'Leonardo DiCaprio, Kate Winslet, Billy Zane',
 'forbidden love, class divide, tragedy, shipwreck, survival', 'sweeping, romantic, heartbreaking',
 FALSE, FALSE, 81, '2026-01-19 10:00:00'),
('John Wick',
 'A retired hitman mourning his wife is pulled back into the criminal underworld when a mobster''s son steals his car and kills the puppy she left him. The men responsible soon learn exactly who they provoked.',
 2014, 101, 7.4, 'https://image.tmdb.org/t/p/w500/fZPSd91yGE9fCcCe6OoQr6E3Bev.jpg', NULL,
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8',
 'English', 'R', 'Chad Stahelski', 'Keanu Reeves, Michael Nyqvist, Alfie Allen, Willem Dafoe',
 'revenge, grief, assassins, criminal underworld', 'slick, violent, adrenaline',
 FALSE, TRUE, 87, '2026-01-20 10:00:00'),
('Get Out',
 'A young Black photographer visits his white girlfriend''s family for a weekend. Their overly accommodating welcome slowly reveals something sinister lurking beneath the polite smiles.',
 2017, 104, 7.8, 'https://image.tmdb.org/t/p/w500/tFXcEccSQMf3lfhfXKSU9iRBpa3.jpg', NULL,
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
 'English', 'R', 'Jordan Peele', 'Daniel Kaluuya, Allison Williams, Catherine Keener',
 'racism, social horror, manipulation, hypnosis', 'suspenseful, unsettling, smart, scary',
 FALSE, FALSE, 79, '2026-01-21 10:00:00'),
('The Godfather',
 'The aging patriarch of a New York crime family hands control of his empire to his reluctant youngest son, Michael, whose transformation from outsider to ruthless boss changes the family forever.',
 1972, 175, 9.2, 'https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg', 'https://image.tmdb.org/t/p/w1280/tmU7GeKVybMWFButWEGl2M4GeiP.jpg',
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://test-streams.mux.dev/tos_ismc/main.m3u8',
 'English', 'R', 'Francis Ford Coppola', 'Marlon Brando, Al Pacino, James Caan, Diane Keaton',
 'family, power, loyalty, mafia, corruption', 'brooding, operatic, classic',
 FALSE, FALSE, 90, '2026-01-22 10:00:00'),
('Coco',
 'Twelve-year-old Miguel dreams of becoming a musician despite his family''s ban on music. On the Day of the Dead he is transported to the Land of the Dead, where he uncovers the truth about his family''s past.',
 2017, 105, 8.4, 'https://image.tmdb.org/t/p/w500/gGEsBPAijhVUFoiNpgZXqRVWJt2.jpg', NULL,
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
 'English', 'PG', 'Lee Unkrich', 'Anthony Gonzalez, Gael Garcia Bernal, Benjamin Bratt',
 'family, memory, music, Day of the Dead, following your dreams', 'heartwarming, colorful, emotional, happy ending',
 FALSE, FALSE, 84, '2026-01-23 10:00:00'),
('Up',
 'Grieving widower Carl ties thousands of balloons to his house and floats away toward South America, only to discover an eager young Wilderness Explorer has stowed away on his porch.',
 2009, 96, 8.3, 'https://image.tmdb.org/t/p/w500/mFvoEwSfLqbcWwFsDjQebn9bzFe.jpg', NULL,
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
 'English', 'PG', 'Pete Docter', 'Ed Asner, Jordan Nagai, Christopher Plummer',
 'grief, adventure, unlikely friendship, keeping promises, old age', 'heartwarming, funny, emotional, happy ending',
 FALSE, FALSE, 80, '2026-01-24 10:00:00'),
('Kill Bill: Vol. 1',
 'A former assassin known only as The Bride wakes from a four-year coma and sets out to take revenge on the team of killers who betrayed her, crossing their names off one by one.',
 2003, 111, 8.2, 'https://image.tmdb.org/t/p/w500/v7TaX8kXMXs5yFFGR41guUDNcnB.jpg', NULL,
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8',
 'English', 'R', 'Quentin Tarantino', 'Uma Thurman, Lucy Liu, Vivica A. Fox, David Carradine',
 'revenge, martial arts, strong female protagonist, betrayal, assassins', 'stylish, violent, bold',
 FALSE, FALSE, 82, '2026-01-25 10:00:00'),
('Gravity',
 'When debris destroys their shuttle, a medical engineer on her first space mission and a veteran astronaut are left drifting in orbit with dwindling oxygen and no way to contact Earth.',
 2013, 91, 7.7, 'https://image.tmdb.org/t/p/w500/kZ2nZw8D681aphje8NJi8EfbL1U.jpg', NULL,
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
 'English', 'PG-13', 'Alfonso Cuaron', 'Sandra Bullock, George Clooney',
 'survival in space, grief, resilience, strong female protagonist, isolation', 'tense, immersive, breathtaking',
 FALSE, FALSE, 76, '2026-01-26 10:00:00'),
('The Martian',
 'Presumed dead and left behind on Mars, astronaut and botanist Mark Watney must science his way to survival, growing food and rigging equipment while NASA races to bring him home.',
 2015, 144, 8.0, 'https://image.tmdb.org/t/p/w500/3ndAx3weG6KDkJIRMCi5vXX6Dyb.jpg', NULL,
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://test-streams.mux.dev/tos_ismc/main.m3u8',
 'English', 'PG-13', 'Ridley Scott', 'Matt Damon, Jessica Chastain, Kristen Wiig, Chiwetel Ejiofor',
 'survival, ingenuity, science, rescue mission, space exploration', 'optimistic, funny, uplifting, happy ending',
 FALSE, TRUE, 85, '2026-01-27 10:00:00'),
('Arrival',
 'When twelve mysterious spacecraft touch down around the world, linguist Louise Banks is recruited to communicate with the visitors. Learning their language begins to change how she experiences time itself.',
 2016, 116, 7.9, 'https://image.tmdb.org/t/p/w500/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg', NULL,
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
 'English', 'PG-13', 'Denis Villeneuve', 'Amy Adams, Jeremy Renner, Forest Whitaker',
 'language, first contact, aliens, time, grief, strong female protagonist', 'cerebral, emotional, contemplative',
 FALSE, FALSE, 78, '2026-01-28 10:00:00'),
('Blade Runner 2049',
 'A new blade runner, Officer K, unearths a long-buried secret that could plunge what is left of society into chaos. His search leads him to Rick Deckard, a former blade runner who has been missing for thirty years.',
 2017, 164, 8.0, 'https://image.tmdb.org/t/p/w500/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg', 'https://image.tmdb.org/t/p/w1280/ilRyazdMJwN05exqhwK4tMKBYZs.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
 'English', 'R', 'Denis Villeneuve', 'Ryan Gosling, Harrison Ford, Ana de Armas, Sylvia Hoeks',
 'humanity, memory, artificial life, replicants, identity', 'atmospheric, melancholic, visually stunning',
 TRUE, FALSE, 83, '2026-01-29 10:00:00'),
('Whiplash',
 'An ambitious young jazz drummer enrols at an elite music conservatory and is pushed to the edge by a ferocious instructor who believes greatness can only be forged through relentless pressure.',
 2014, 107, 8.5, 'https://image.tmdb.org/t/p/w500/7fn624j5lj3xTme2SgiLCeuedmO.jpg', NULL,
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8',
 'English', 'R', 'Damien Chazelle', 'Miles Teller, J.K. Simmons, Melissa Benoist',
 'ambition, obsession, abusive mentorship, jazz drumming, perfectionism', 'intense, electrifying, gripping',
 FALSE, FALSE, 79, '2026-01-30 10:00:00'),
('Inside Out',
 'Inside the mind of eleven-year-old Riley, her emotions Joy, Sadness, Anger, Fear and Disgust steer her through a difficult move to a new city, until Joy and Sadness get lost in the far corners of her memory.',
 2015, 95, 8.1, 'https://image.tmdb.org/t/p/w500/2H1TmgdfNtsKlU9jKdeNyYL5y8T.jpg', NULL,
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
 'English', 'PG', 'Pete Docter', 'Amy Poehler, Phyllis Smith, Bill Hader, Lewis Black',
 'emotions, growing up, the value of sadness, family, memory', 'heartwarming, clever, emotional, happy ending',
 FALSE, FALSE, 81, '2026-01-31 10:00:00'),
('Toy Story',
 'Woody, a pull-string cowboy and a boy''s favourite toy, feels threatened when flashy space ranger Buzz Lightyear arrives. A rivalry that strands them both in the outside world turns into an unlikely friendship.',
 1995, 81, 8.3, 'https://image.tmdb.org/t/p/w500/uXDfjJbdP4ijW5hWSBrPrlKpxab.jpg', NULL,
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://test-streams.mux.dev/tos_ismc/main.m3u8',
 'English', 'G', 'John Lasseter', 'Tom Hanks, Tim Allen, Don Rickles',
 'friendship, jealousy, loyalty, toys come to life', 'fun, warm, nostalgic, happy ending',
 FALSE, FALSE, 77, '2026-02-01 10:00:00'),
('Wonder Woman',
 'Diana, an Amazon princess raised on a hidden island, leaves home when an American pilot crashes offshore with news of a world war. Fighting alongside him, she discovers her full powers and her true destiny.',
 2017, 141, 7.4, 'https://image.tmdb.org/t/p/w500/imekS7f1OuHyUP2LAiTEM0zBzUz.jpg', NULL,
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
 'English', 'PG-13', 'Patty Jenkins', 'Gal Gadot, Chris Pine, Robin Wright',
 'superhero, strong female protagonist, heroism, love versus war, compassion', 'inspiring, rousing, hopeful',
 FALSE, FALSE, 78, '2026-02-05 10:00:00'),
('Everything Everywhere All at Once',
 'A stressed laundromat owner in the middle of a tax audit discovers she can access the skills of her alternate selves across the multiverse, and must use them to stop a threat that is tearing her family apart.',
 2022, 139, 7.8, 'https://image.tmdb.org/t/p/w500/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg', NULL,
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
 'English', 'R', 'Daniel Kwan, Daniel Scheinert', 'Michelle Yeoh, Ke Huy Quan, Stephanie Hsu, Jamie Lee Curtis',
 'multiverse, mother-daughter relationship, family, kindness, strong female protagonist', 'wild, absurd, emotional, happy ending',
 FALSE, TRUE, 86, '2026-02-10 10:00:00'),
('Top Gun: Maverick',
 'Decades after his first flight school days, Pete "Maverick" Mitchell is called back to train an elite group of young pilots, including the son of his late best friend, for a near-impossible mission.',
 2022, 131, 8.2, 'https://image.tmdb.org/t/p/w500/62HCnUTziyWcpDaBO2i1DX17ljH.jpg', 'https://image.tmdb.org/t/p/w1280/AaV1YIdWKnjAIAOe8UUKBFm327v.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8',
 'English', 'PG-13', 'Joseph Kosinski', 'Tom Cruise, Miles Teller, Jennifer Connelly, Jon Hamm',
 'legacy, mentorship, redemption, fighter pilots, aviation', 'thrilling, nostalgic, crowd-pleasing',
 FALSE, TRUE, 90, '2026-02-15 10:00:00'),
('Spider-Man: Into the Spider-Verse',
 'Brooklyn teenager Miles Morales gains spider powers just as a collider tears open the multiverse, bringing Spider-People from other dimensions into his world. Together they must stop the Kingpin before reality collapses.',
 2018, 117, 8.4, 'https://image.tmdb.org/t/p/w500/iiZZdoQBEYBv6id8su7ImL0oCbD.jpg', 'https://image.tmdb.org/t/p/w1280/qGQf2OHIkoh89K8XeKQzhxczf96.jpg',
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
 'English', 'PG', 'Peter Ramsey, Bob Persichetti, Rodney Rothman', 'Shameik Moore, Hailee Steinfeld, Jake Johnson, Mahershala Ali',
 'superhero, multiverse, coming of age, anyone can be a hero', 'energetic, stylish, funny, uplifting',
 FALSE, FALSE, 88, '2026-02-25 10:00:00');

-- Genre links (by title/slug so the script does not depend on generated ids).
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Interstellar' AND g.slug IN ('sci-fi', 'drama', 'adventure');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Inception' AND g.slug IN ('sci-fi', 'action', 'thriller');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'The Dark Knight' AND g.slug IN ('action', 'crime', 'drama');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'The Matrix' AND g.slug IN ('sci-fi', 'action');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Fight Club' AND g.slug IN ('drama', 'thriller');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Pulp Fiction' AND g.slug IN ('crime', 'drama');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'The Shawshank Redemption' AND g.slug IN ('drama', 'crime');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Forrest Gump' AND g.slug IN ('drama', 'romance', 'comedy');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Gladiator' AND g.slug IN ('action', 'drama', 'adventure', 'history');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Mad Max: Fury Road' AND g.slug IN ('action', 'sci-fi', 'adventure');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Parasite' AND g.slug IN ('thriller', 'drama', 'comedy');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Avengers: Endgame' AND g.slug IN ('action', 'sci-fi', 'adventure');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Joker' AND g.slug IN ('crime', 'drama', 'thriller');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Spirited Away' AND g.slug IN ('animation', 'fantasy', 'family', 'adventure');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Dune' AND g.slug IN ('sci-fi', 'adventure', 'drama');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Dune: Part Two' AND g.slug IN ('sci-fi', 'adventure', 'action');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Oppenheimer' AND g.slug IN ('drama', 'history', 'thriller');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'La La Land' AND g.slug IN ('romance', 'drama', 'music');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Titanic' AND g.slug IN ('romance', 'drama', 'history');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'John Wick' AND g.slug IN ('action', 'thriller', 'crime');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Get Out' AND g.slug IN ('horror', 'thriller', 'mystery');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'The Godfather' AND g.slug IN ('crime', 'drama');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Coco' AND g.slug IN ('animation', 'family', 'fantasy', 'music');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Up' AND g.slug IN ('animation', 'family', 'adventure', 'comedy');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Kill Bill: Vol. 1' AND g.slug IN ('action', 'crime', 'thriller');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Gravity' AND g.slug IN ('sci-fi', 'thriller', 'drama');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'The Martian' AND g.slug IN ('sci-fi', 'adventure', 'drama');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Arrival' AND g.slug IN ('sci-fi', 'drama', 'mystery');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Blade Runner 2049' AND g.slug IN ('sci-fi', 'drama', 'mystery');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Whiplash' AND g.slug IN ('drama', 'music');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Inside Out' AND g.slug IN ('animation', 'family', 'comedy');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Toy Story' AND g.slug IN ('animation', 'family', 'comedy', 'adventure');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Wonder Woman' AND g.slug IN ('action', 'fantasy', 'adventure');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Everything Everywhere All at Once' AND g.slug IN ('sci-fi', 'comedy', 'action');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Top Gun: Maverick' AND g.slug IN ('action', 'drama');
INSERT INTO movie_genres (movie_id, genre_id) SELECT m.id, g.id FROM movies m, genres g WHERE m.title = 'Spider-Man: Into the Spider-Verse' AND g.slug IN ('animation', 'action', 'sci-fi', 'family');

-- Progressive MP4 fallback rendition for every title (used when HLS is unavailable).
INSERT INTO video_assets (movie_id, asset_type, format, url, quality, label, sort_order)
SELECT id, 'FEATURE', 'MP4', 'https://download.blender.org/durian/trailer/sintel_trailer-720p.mp4', '720p', 'MP4 fallback (Sintel, CC-BY Blender Foundation)', 1
FROM movies;

-- Series ---------------------------------------------------------------------------------------------------------
INSERT INTO series (title, description, start_year, end_year, rating, poster_url, backdrop_url, trailer_url, language, content_rating, featured) VALUES
('Stranger Things', 'When a young boy vanishes in a small Indiana town, his friends, family and the local police chief are drawn into a mystery involving secret government experiments, a girl with telekinetic powers and a terrifying parallel dimension.',
 2016, 2025, 8.7, 'https://image.tmdb.org/t/p/w500/49WJfeN0moxb9IPfGn8AIqMGskD.jpg', 'https://image.tmdb.org/t/p/w1280/56v2KjBlU4XaOv9rVYEQypROD7P.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'English', 'TV-14', TRUE),
('Breaking Bad', 'A high school chemistry teacher diagnosed with terminal cancer teams up with a former student to manufacture methamphetamine, securing his family''s future while sliding into the criminal underworld.',
 2008, 2013, 9.5, 'https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg', 'https://image.tmdb.org/t/p/w1280/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'English', 'TV-MA', TRUE),
('Dark', 'A child''s disappearance in a German forest town exposes the fractured relationships of four families and a time-travel conspiracy spanning several generations.',
 2017, 2020, 8.7, 'https://image.tmdb.org/t/p/w500/apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg', NULL,
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'German', 'TV-MA', FALSE),
('The Crown', 'A dramatised history of the reign of Queen Elizabeth II, following the political rivalries and personal sacrifices behind the events that shaped the second half of the twentieth century.',
 2016, 2023, 8.6, 'https://image.tmdb.org/t/p/w500/1M876KPjulVwppEpldhdc8V4o68.jpg', NULL,
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'English', 'TV-MA', FALSE),
('Chernobyl', 'The true story of the 1986 nuclear disaster in Soviet Ukraine and the scientists, workers and first responders who sacrificed themselves to contain it.',
 2019, 2019, 9.3, 'https://image.tmdb.org/t/p/w500/hlLXt2tOPT6RRnjiUmoxyG1LTFi.jpg', NULL,
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'English', 'TV-MA', FALSE),
('Sherlock', 'A modern-day reimagining of Sherlock Holmes in which the brilliant consulting detective and his flatmate, army doctor John Watson, solve baffling crimes across London.',
 2010, 2017, 9.0, 'https://image.tmdb.org/t/p/w500/7WTsnHkbA0FaG6R9twfFde0I9hl.jpg', NULL,
 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 'English', 'TV-14', FALSE),
('The Last of Us', 'Twenty years after a fungal outbreak collapses civilisation, hardened smuggler Joel is hired to escort fourteen-year-old Ellie across a dangerous, overgrown America.',
 2023, NULL, 8.6, 'https://image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg', 'https://image.tmdb.org/t/p/w1280/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg',
 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', 'English', 'TV-MA', TRUE),
('Wednesday', 'Wednesday Addams investigates a string of monstrous killings while navigating new friendships and rivalries at Nevermore Academy, a boarding school for outcasts.',
 2022, NULL, 8.1, 'https://image.tmdb.org/t/p/w500/9PFonBhy4cQy7Jz20NpMygczOkv.jpg', NULL,
 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 'English', 'TV-14', FALSE);

INSERT INTO series_genres (series_id, genre_id) SELECT s.id, g.id FROM series s, genres g WHERE s.title = 'Stranger Things' AND g.slug IN ('sci-fi', 'horror', 'drama');
INSERT INTO series_genres (series_id, genre_id) SELECT s.id, g.id FROM series s, genres g WHERE s.title = 'Breaking Bad' AND g.slug IN ('crime', 'drama', 'thriller');
INSERT INTO series_genres (series_id, genre_id) SELECT s.id, g.id FROM series s, genres g WHERE s.title = 'Dark' AND g.slug IN ('sci-fi', 'mystery', 'thriller');
INSERT INTO series_genres (series_id, genre_id) SELECT s.id, g.id FROM series s, genres g WHERE s.title = 'The Crown' AND g.slug IN ('drama', 'history');
INSERT INTO series_genres (series_id, genre_id) SELECT s.id, g.id FROM series s, genres g WHERE s.title = 'Chernobyl' AND g.slug IN ('drama', 'history', 'thriller');
INSERT INTO series_genres (series_id, genre_id) SELECT s.id, g.id FROM series s, genres g WHERE s.title = 'Sherlock' AND g.slug IN ('crime', 'mystery', 'drama');
INSERT INTO series_genres (series_id, genre_id) SELECT s.id, g.id FROM series s, genres g WHERE s.title = 'The Last of Us' AND g.slug IN ('drama', 'adventure', 'horror');
INSERT INTO series_genres (series_id, genre_id) SELECT s.id, g.id FROM series s, genres g WHERE s.title = 'Wednesday' AND g.slug IN ('comedy', 'mystery', 'fantasy');

INSERT INTO seasons (series_id, season_number, title, release_year) SELECT id, 1, 'Season 1', start_year FROM series;

INSERT INTO episodes (season_id, episode_number, title, description, duration_minutes, video_url)
SELECT se.id, e.num, e.title, e.descr, e.mins, e.url
FROM seasons se JOIN series s ON s.id = se.series_id
JOIN (
    SELECT 'Stranger Things' AS st, 1 AS num, 'Chapter One: The Vanishing of Will Byers' AS title, 'A boy disappears on his way home, and a strange girl appears in the woods.' AS descr, 48 AS mins, 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' AS url
    UNION ALL SELECT 'Stranger Things', 2, 'Chapter Two: The Weirdo on Maple Street', 'The boys hide the mysterious girl while the search for Will intensifies.', 55, 'https://test-streams.mux.dev/tos_ismc/main.m3u8'
    UNION ALL SELECT 'Stranger Things', 3, 'Chapter Three: Holly, Jolly', 'A desperate mother tries to reach her son through flickering lights.', 51, 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8'
    UNION ALL SELECT 'Breaking Bad', 1, 'Pilot', 'A chemistry teacher receives life-changing news and makes a dangerous choice.', 58, 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
    UNION ALL SELECT 'Breaking Bad', 2, 'Cat''s in the Bag...', 'Walt and Jesse must deal with the aftermath of their first deal.', 48, 'https://test-streams.mux.dev/tos_ismc/main.m3u8'
    UNION ALL SELECT 'Breaking Bad', 3, '...And the Bag''s in the River', 'Walt faces an impossible decision about a captive.', 48, 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8'
    UNION ALL SELECT 'Dark', 1, 'Secrets', 'A missing boy reopens old wounds in the town of Winden.', 51, 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8'
    UNION ALL SELECT 'Dark', 2, 'Lies', 'A discovery in the forest raises questions nobody wants to answer.', 44, 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
    UNION ALL SELECT 'Dark', 3, 'Past and Present', 'The caves beneath Winden hold a secret about time.', 45, 'https://test-streams.mux.dev/tos_ismc/main.m3u8'
    UNION ALL SELECT 'The Crown', 1, 'Wolferton Splash', 'A young princess marries as her father''s health declines.', 57, 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8'
    UNION ALL SELECT 'The Crown', 2, 'Hyde Park Corner', 'A royal tour abroad is overshadowed by news from home.', 61, 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
    UNION ALL SELECT 'The Crown', 3, 'Windsor', 'A new monarch must navigate family and constitutional duty.', 59, 'https://test-streams.mux.dev/tos_ismc/main.m3u8'
    UNION ALL SELECT 'Chernobyl', 1, '1:23:45', 'An explosion at the nuclear plant is met with denial.', 60, 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8'
    UNION ALL SELECT 'Chernobyl', 2, 'Please Remain Calm', 'Scientists race to understand the true scale of the disaster.', 65, 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8'
    UNION ALL SELECT 'Chernobyl', 3, 'Open Wide, O Earth', 'The human cost of containment becomes clear.', 65, 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
    UNION ALL SELECT 'Sherlock', 1, 'A Study in Pink', 'Sherlock and John meet and investigate a series of apparent suicides.', 88, 'https://test-streams.mux.dev/tos_ismc/main.m3u8'
    UNION ALL SELECT 'Sherlock', 2, 'The Blind Banker', 'Cryptic symbols across London point to a smuggling ring.', 89, 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8'
    UNION ALL SELECT 'Sherlock', 3, 'The Great Game', 'A mysterious bomber challenges Sherlock to a deadly game.', 89, 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
    UNION ALL SELECT 'The Last of Us', 1, 'When You''re Lost in the Darkness', 'A global outbreak upends Joel''s life; years later he meets Ellie.', 81, 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8'
    UNION ALL SELECT 'The Last of Us', 2, 'Infected', 'Joel, Tess and Ellie cross a ruined city.', 53, 'https://test-streams.mux.dev/tos_ismc/main.m3u8'
    UNION ALL SELECT 'The Last of Us', 3, 'Long, Long Time', 'A survivalist''s story unfolds over two decades.', 76, 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8'
    UNION ALL SELECT 'Wednesday', 1, 'Wednesday''s Child Is Full of Woe', 'Wednesday arrives at Nevermore Academy after an incident at her old school.', 59, 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
    UNION ALL SELECT 'Wednesday', 2, 'Woe Is the Loneliest Number', 'A school competition and a monster sighting test Wednesday.', 50, 'https://test-streams.mux.dev/tos_ismc/main.m3u8'
    UNION ALL SELECT 'Wednesday', 3, 'Friend or Woe', 'Wednesday investigates the history of Nevermore.', 47, 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8'
) e ON e.st = s.title
WHERE se.season_number = 1;
