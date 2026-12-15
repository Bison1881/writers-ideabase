# Writes data/stories/stories.json: the lists the story idea maker draws on (CC BY 4.0).
# Items may carry from and to years and genres (keys of GENRES); no genres means any genre.
# Run: python scripts/build-stories.py
import json
import os

GENRES = {
    'western': 'Western', 'mystery': 'Mystery', 'thriller': 'Thriller', 'crime': 'Crime', 'romance': 'Romance',
    'literary': 'Literary', 'historical': 'Historical', 'fantasy': 'Fantasy', 'scifi': 'Science fiction', 'horror': 'Horror',
    'adventure': 'Adventure', 'war': 'War', 'family': 'Family saga', 'coming-of-age': 'Coming of age', 'comedy': 'Comedy',
}


def I(text, f=None, t=None, g=None):
    o = {'text': text}
    if f:
        o['from'] = f
    if t:
        o['to'] = t
    if g:
        o['genres'] = g.split()
    return o


# "When ..." : what starts it. Written without he or she, so any lead fits.
incidents = [
    I("a stranger rides in on a dead man's horse", 1700, 1920, 'western mystery'),
    I('the bank takes the land the family has worked for three generations', 1850, None, 'western family literary'),
    I('a body turns up in the river below the mill', None, None, 'mystery crime'),
    I('a letter arrives, written years ago by someone long dead', None, None, 'mystery family literary'),
    I('the only doctor for fifty miles disappears', 1800, None, 'mystery western thriller'),
    I('a child goes missing during the town fair', None, None, 'mystery crime thriller horror'),
    I("a fire destroys the town's only school", 1800, None, 'literary family western'),
    I('a sealed room is opened for the first time in a hundred years', None, None, 'mystery horror fantasy'),
    I('war comes to the valley', None, None, 'war historical family'),
    I('the soldiers come home, and one of them is not who he says he is', None, None, 'war mystery historical'),
    I('an old enemy walks back into town', None, None, 'western crime thriller'),
    I('a will leaves everything to a person nobody has heard of', 1700, None, 'mystery family comedy'),
    I('a wedding is called off on the morning of the day', None, None, 'romance comedy family'),
    I('two rivals are forced to share a house for one winter', None, None, 'romance comedy'),
    I('an old love comes back to town engaged to someone else', None, None, 'romance literary'),
    I('a ship comes into harbour with no one on board', None, None, 'mystery horror adventure'),
    I('the mine collapses with forty men inside', 1800, None, 'historical literary family'),
    I('a witness to a murder asks the lead for help, then vanishes', None, None, 'crime thriller mystery'),
    I('a fortune in stolen money is found under the floor of a church', 1850, None, 'crime comedy western'),
    I('a sickness spreads through the town and no one knows where it started', None, None, 'horror historical thriller'),
    I('the river floods and washes up something that was meant to stay buried', None, None, 'mystery horror crime'),
    I("a map turns up in a dead sailor's sea chest", None, 1950, 'adventure fantasy'),
    I('a prophecy names the wrong person', None, None, 'fantasy comedy'),
    I('the old king dies without naming an heir', None, 1800, 'fantasy historical'),
    I('the magic everyone relies on starts to fail', None, None, 'fantasy'),
    I('a door appears where no door should be', None, None, 'fantasy horror'),
    I('a signal comes from a part of the sky that should be empty', 1950, None, 'scifi'),
    I('the colony ship wakes its crew forty years early', 2050, None, 'scifi thriller'),
    I('a machine starts asking questions it was never built to ask', 1990, None, 'scifi literary'),
    I('the power goes out across the whole country and stays out', 1950, None, 'thriller scifi'),
    I('a recording surfaces that proves the official story was a lie', 1950, None, 'thriller crime mystery'),
    I('a video of the lead doing something terrible spreads overnight', 2005, None, 'thriller'),
    I('a phone call comes from a number that belonged to someone dead', 1950, None, 'horror mystery thriller'),
    I('the factory that feeds the whole town announces it is closing', 1850, None, 'literary family'),
    I('a parent dies, and the funeral brings the whole family back together', None, None, 'family literary comedy'),
    I('a sibling comes home after twenty years without a word', None, None, 'family literary'),
    I('a summer job turns into something much bigger', 1900, None, 'coming-of-age comedy adventure'),
    I('the first day at a new school goes badly wrong', 1870, None, 'coming-of-age comedy'),
    I('a secret about who the real father is comes out at a family dinner', None, None, 'family literary comedy'),
    I('a hurricane traps a dozen strangers in a roadside motel', 1930, None, 'thriller horror comedy'),
    I('a train is stopped by snow halfway across the mountains', 1850, None, 'mystery thriller romance'),
    I('the town votes to drown the valley for a new dam', 1900, None, 'literary western family'),
    I('a cattle drive loses its trail boss on the first night', 1860, 1900, 'western adventure'),
    I('the railroad is coming, and it needs this exact piece of land', 1840, 1920, 'western historical'),
    I('a preacher arrives and half the town starts to follow him', None, None, 'western literary horror'),
    I('a famous outlaw is reported dead, then seen alive', 1850, 1930, 'western mystery'),
    I('the lighthouse keeper stops lighting the lamp', 1800, None, 'mystery literary horror'),
    I('a gift arrives from someone who should not know where the lead lives', None, None, 'thriller horror crime'),
    I('the lead is accused of a crime committed by someone they love', None, None, 'crime family literary'),
    I('a ransom note arrives for someone no one knew was missing', 1850, None, 'crime mystery thriller'),
    I('an expedition goes into the mountains and only one person comes back', None, None, 'adventure horror mystery'),
    I('the harvest fails for the second year running', None, None, 'historical family literary'),
    I("a ship's crew mutinies far from any port", None, 1950, 'adventure historical'),
    I('the lead wins a fortune and loses every friend within a month', 1900, None, 'comedy literary'),
    I('an invitation arrives to a party at a house that burned down years ago', None, None, 'horror mystery'),
    I('a peace treaty is signed, and someone wants it broken by spring', None, None, 'war thriller historical fantasy'),
    I('the lead is left in charge of a business they know nothing about', 1800, None, 'comedy family'),
    I("a stranger saves the lead's life and asks for nothing in return", None, None, 'romance western thriller'),
    I('a hospital ward is quarantined with the lead inside', 1900, None, 'thriller literary horror'),
    I('an old case is reopened because of new evidence', 1900, None, 'crime mystery'),
]

# "... must ..." : the goal, as a verb phrase.
goals = [
    I('find out who killed the man in the river', None, None, 'mystery crime'),
    I('get the family through one more winter', None, None, 'family historical literary western'),
    I('clear a name that everyone else has already given up on', None, None, 'crime mystery western'),
    I('bring a missing child home', None, None, 'thriller mystery crime'),
    I('keep a promise made to a dying friend', None, None, 'western literary war adventure'),
    I('hold the town together long enough for help to come', None, None, 'western war horror'),
    I('win back the one person they were too proud to keep', None, None, 'romance literary'),
    I('choose between the person they love and the place they belong', None, None, 'romance literary family'),
    I('get across the border with the one thing that proves the truth', None, None, 'thriller war adventure'),
    I('find the money before the people who lost it do', None, None, 'crime comedy thriller'),
    I('save the farm', None, None, 'family western'),
    I('expose the person everyone trusts most', None, None, 'thriller crime mystery'),
    I('put an old wrong right', None, None, 'literary western'),
    I('survive until morning', None, None, 'horror thriller'),
    I('finish what a parent started', None, None, 'family adventure literary'),
    I('stop the war before it starts', None, None, 'war fantasy thriller'),
    I('find the way home', None, None, 'adventure fantasy scifi war'),
    I('learn the truth about where they came from', None, None, 'family mystery fantasy coming-of-age'),
    I('keep a secret that would ruin the people they love', None, None, 'literary family thriller'),
    I('break a curse that runs in the family', None, None, 'fantasy horror'),
    I('make it to the end of the season without being found out', None, None, 'comedy coming-of-age romance'),
    I('stand up to the people who run the town', None, None, 'western literary crime'),
    I('get the crew home alive', None, None, 'adventure war scifi'),
    I('prove the machine is more than a machine', 1990, None, 'scifi'),
    I('find out what really happened that night', None, None, 'mystery thriller horror'),
    I('choose a side', None, None, 'war historical fantasy'),
    I('forgive someone who has not asked for it', None, None, 'literary family'),
    I('win the one fight that matters', None, None, 'western adventure'),
    I('pass as someone they are not', None, None, 'comedy thriller historical'),
    I('rebuild what the fire took', None, None, 'family literary'),
]

# "... before ..." : the clock.
clocks = [
    I('the river freezes'), I('the first snow closes the pass'), I('the trial starts on Monday', 1700), I('the election', 1800),
    I('the baby comes'), I('the ship sails at dawn'), I('the harvest rots in the field'), I('the money runs out'),
    I('the soldiers arrive'), I('the wedding'), I('the end of the summer'), I('the rains come'),
    I('the stranger leaves town'), I('the last train out', 1840), I('the bank forecloses', 1850), I('the witness changes their story'),
    I('the moon is full', None, None, 'fantasy horror'), I('the reactor fails', 1950, None, 'scifi thriller'), I('the oxygen runs out', 1950, None, 'scifi thriller'),
    I('the news breaks', 1850), I('the funeral'), I('the old man dies and takes the secret with him'), I('the storm hits'),
    I('the deadline the kidnappers set', None, None, 'crime thriller'), I('the war reaches the valley', None, None, 'war historical'), I('the sun comes up', None, None, 'horror thriller'),
]

# "... or lose ..." : what is at stake.
stakes = [
    I('the farm'), I('the only family left'), I('the trust of the whole town'), I('a life that took years to build'), I('the one person who ever believed in them'),
    I('everything the family has worked for'), I('the right to stay'), I('any chance of being forgiven'), I('a child'), I('their freedom'),
    I('the town itself'), I('their good name'), I('the truth, for good'), I('a love that only comes once'), I('their life'), I('their mind', None, None, 'horror'),
    I('the peace', None, None, 'war fantasy'), I('the crew', None, None, 'scifi adventure'), I('the business', 1800, None, 'comedy family'), I('the house', None, None, 'family horror'),
]

# "..., but ..." : what stands in the way.
opposition = [
    I('the one person who can help is the one who wronged them'), I('the law is on the wrong side', None, None, 'western crime'), I('the town would rather not know'),
    I('the truth would hurt someone they love'), I('a rival wants the same thing and will not play fair'), I('the land itself seems to fight back', None, None, 'western horror adventure'),
    I('they have done something they cannot admit'), I('every ally has a price'), I('nobody believes them'), I('the people in charge are the ones behind it', None, None, 'thriller crime'),
    I('they are falling for the person they should be stopping', None, None, 'romance thriller crime'), I('the past keeps coming back in the shape of an old friend'),
    I('a family loyalty pulls the other way', None, None, 'family crime literary'), I('time is running out faster than anyone admits'), I('something in the house does not want them to leave', None, None, 'horror'),
    I('the enemy is someone they used to be', None, None, 'literary war'), I('the rules they live by would have to break', None, None, 'western literary'), I('winning means becoming the thing they hate'),
    I('a storm and a broken leg come in the same week', None, None, 'comedy adventure'), I('their own pride gets in the way at every turn'),
    I('the magic asks for a price no one will name', None, None, 'fantasy'), I('the machines are watching everything', 1990, None, 'scifi thriller'), I('the other side has better guns and fewer doubts', None, None, 'war western'),
    I('their family thinks they are making a fool of themselves', None, None, 'comedy romance coming-of-age family'),
]


# Turning points. dir: up (things get better for the lead) or down (worse); none means either.
def B(text, d=None, g=None):
    o = {'text': text}
    if d:
        o['dir'] = d
    if g:
        o['genres'] = g.split()
    return o


beats = {
    'opening': [
        B('An ordinary day that is already going wrong in small ways.'), B('The lead at work, good at it and quietly unhappy.'), B('A family meal where nobody says what they mean.'),
        B('The lead keeps a small promise, which shows the kind of person they are.'), B("The town, seen from the lead's window, before anything changes."),
        B('A habit the lead will have to give up by the end.'), B('The lead turns down something they want, out of fear.'), B('A funeral or a market day: everyone in one place.'),
    ],
    'turn': [
        B('The lead makes a choice that cannot be taken back.'), B('A trusted friend turns out to be working for the other side.', 'down'), B('The lead finds the first real clue, and someone sees them find it.', 'down', 'mystery crime thriller'),
        B('A stranger offers help at a price.', 'up'), B('The lead is blamed for what the enemy did.', 'down'), B('The lead leaves home for the first time.', None, 'adventure coming-of-age fantasy'),
        B('The plan works, and that is the problem: now everyone knows.', 'down'), B('An enemy becomes an ally for one night.', 'up'), B('The lead says yes to something they swore they never would.'),
        B('A kiss that should not have happened.', None, 'romance'), B('Someone dies because of a choice the lead made.', 'down'), B('The lead finds the piece everyone else missed.', 'up'),
    ],
    'midpoint': [
        B('A false victory: the lead gets what they wanted and it is not enough.', 'up'), B('A false defeat: everything seems lost, but the lead learns something the enemy does not know.', 'down'),
        B('The truth comes out and, for once, people listen.', 'up'), B('The lead stops running and turns to face it.', 'up'), B('A secret from the past comes out in public.', 'down'),
        B('The real enemy shows their face.', 'down'), B('The lead and the love interest stop pretending.', 'up', 'romance'), B('The lead loses the one thing that made the goal possible.', 'down'),
        B('The lead realises the goal was the wrong one all along.'), B('Someone the lead saved earlier comes back to return the favour.', 'up'),
    ],
    'dark': [
        B('Alone, beaten and out of ideas: the lowest point.', 'down'), B('The lead walks away from everyone who tried to help.', 'down'), B('The person the lead was protecting turns on them.', 'down'),
        B('The lead is locked up, run out of town or left for dead.', 'down'), B('The lead gets the chance to give up and keep what is left, and almost takes it.', 'down'),
        B('A death, and the lead blames themselves.', 'down'), B('The lead becomes the thing they were fighting, for one terrible hour.', 'down'), B('The fire, the flood or the bank takes the last of it.', 'down'),
    ],
    'climax': {
        'happy': [B('The lead risks everything on one move, and it works.'), B('The lead tells the whole truth, in front of everyone, and it turns the room.'), B('Help comes from the last person anyone expected, because of who the lead has become.'), B('The lead outthinks the enemy instead of outfighting them.')],
        'sad': [B('The lead wins the fight and loses the reason for it.'), B('The lead makes the right choice and pays for it with everything.'), B('The truth comes out too late to save anyone.'), B('The lead walks into the trap with open eyes, to save someone else.')],
        'bittersweet': [B('The lead gets what they came for and gives up what they love to keep it.'), B('The lead wins, and someone else pays the price.'), B('The lead lets the enemy go, and that mercy costs them.'), B('The lead saves the town and loses their place in it.')],
        'open': [B('The lead makes a choice, and we do not see what it costs.'), B('The fight ends with nobody sure who won.'), B('The lead walks away from the final fight, and the story lets them.'), B('The truth comes out, and the lead has to decide what to do with it.')],
    },
    'ending': {
        'happy': [B('A new life, earned the hard way.'), B('The family at the table again, one chair different.'), B('The lead keeps the promise from the first page.'), B('The town goes on, a little better than it was.')],
        'sad': [B("Someone else tells the lead's story, years later."), B('The lead stays, alone, in the place they tried to save.'), B('The world goes on as if nothing happened.'), B('A grave, a letter and a life that could have been.')],
        'bittersweet': [B('The lead leaves, and looks back once.'), B('Peace, and an empty place where someone should be.'), B('The lead is free, and has nowhere to go.'), B('A small kindness that shows the lead has changed.')],
        'open': [B('A knock at the door.'), B('The lead on the road, heading somewhere new.'), B('One question left unanswered, on purpose.'), B('The first page again, but the lead is someone else now.')],
    },
}

twists = [
    I('The person the lead is protecting is the one behind it all.'), I('The villain was right about one thing that matters.'), I('The lead caused the disaster that starts the story, and does not remember.'),
    I('The two people the lead is torn between are working together.'), I('The dead man is not dead.', None, None, 'mystery crime western thriller'), I("The letter was written by the lead's own parent.", None, None, 'mystery family'),
    I('The town has been keeping the same secret for fifty years.', None, None, 'mystery horror literary western'), I('The lead is the heir everyone has been looking for.', None, None, 'fantasy family historical'),
    I("The ally is a spy, but for the lead's side."), I('The cure is worse than the sickness.', None, None, 'horror scifi thriller'), I('The ghost is trying to warn them.', None, None, 'horror'),
    I('The map leads back home.', None, None, 'adventure fantasy'), I('The love interest knew who the lead was from the start.', None, None, 'romance'), I('The war ended weeks ago, and no one told them.', None, None, 'war'),
    I('The crime happened, but not the way everyone remembers.', None, None, 'crime mystery'), I('The lead is not the hero of this story: the quiet side character is.'), I('The money was never real.', None, None, 'crime comedy'),
    I('The machine has been protecting them all along.', 1990, None, 'scifi'), I('The child who went missing comes back, grown, for revenge.', None, None, 'thriller horror crime'),
    I('The enemy is family.'), I('The prophecy was invented to keep the people quiet.', None, None, 'fantasy'), I('Everyone at the dinner had a reason to do it.', None, None, 'mystery comedy'),
]

themes = [
    {'name': 'Redemption', 'question': 'Can someone who did a terrible thing earn the right to be forgiven?'},
    {'name': 'Loyalty', 'question': 'What do we owe the people who made us, when they are wrong?'},
    {'name': 'Grief', 'question': 'How do you go on living in a world that someone is missing from?'},
    {'name': 'Belonging', 'question': 'Is home the place you are from, or the people who claim you?'},
    {'name': 'Power', 'question': 'Does power change people, or only show who they were?'},
    {'name': 'Revenge', 'question': 'Does getting even ever put anything right?'},
    {'name': 'Forgiveness', 'question': 'Who is forgiveness really for?'},
    {'name': 'Ambition', 'question': 'How much is worth giving up to get what you want?'},
    {'name': 'Survival', 'question': 'What is left of a person who will do anything to live?'},
    {'name': 'Faith and doubt', 'question': 'What do you hold on to when the thing you believed in fails you?'},
    {'name': 'Coming home', 'question': 'Can you go back to a place that has gone on without you?'},
    {'name': 'Justice', 'question': 'What should a good person do when the law is wrong?'},
    {'name': 'Love and duty', 'question': 'What happens when the heart wants one thing and a promise demands another?'},
    {'name': 'Identity', 'question': 'Are we who we were born, or who we choose to be?'},
    {'name': 'Truth', 'question': 'Is a kind lie ever better than a cruel truth?'},
    {'name': 'Freedom', 'question': 'What would you give up to be free, and would you still be you?'},
]

titles = {
    'patterns': ['The {adj} {noun}', '{adj} {noun}', 'The {noun} of {place}', 'A {noun} for {lead}', '{noun} at {place}', 'The {noun}', "{lead}'s {noun}", 'All the {adj} {plural}'],
    'adjectives': ['Last', 'Long', 'Quiet', 'Hollow', 'Burning', 'Broken', 'Iron', 'Narrow', 'Bitter', 'Small', 'Cold', 'Lost', 'Hard', 'Wild', 'Late', 'Second', 'Empty', 'Silver', 'Dark', 'High'],
    'nouns': ['Season', 'River', 'Reckoning', 'Road', 'Winter', 'Debt', 'Promise', 'Crossing', 'Silence', 'Harvest', 'Ledger', 'House', 'Country', 'Mercy', 'Hour', 'Fire', 'Ground', 'Water', 'Light', 'Return', 'Summer', 'Fever', 'Inheritance', 'Shore'],
    'plurals': ['Rivers', 'Roads', 'Winters', 'Promises', 'Debts', 'Fires', 'Hours', 'Summers', 'Mercies', 'Crossings'],
}

# Story shapes (after Kurt Vonnegut): the three middle turns go up or down in this order.
shapes = [
    {'name': 'Rags to riches', 'about': 'a steady rise', 'dirs': ['up', 'up', 'up'], 'endings': ['happy']},
    {'name': 'Man in a hole', 'about': 'a fall, then a climb back out', 'dirs': ['down', 'down', 'up'], 'endings': ['happy', 'bittersweet']},
    {'name': 'Cinderella', 'about': 'a rise, a fall, then a greater rise', 'dirs': ['up', 'down', 'up'], 'endings': ['happy']},
    {'name': 'Icarus', 'about': 'a rise, then a fall', 'dirs': ['up', 'up', 'down'], 'endings': ['sad', 'bittersweet']},
    {'name': 'Oedipus', 'about': 'a fall, a rise, then a greater fall', 'dirs': ['down', 'up', 'down'], 'endings': ['sad']},
    {'name': 'Tragedy', 'about': 'a steady fall', 'dirs': ['down', 'down', 'down'], 'endings': ['sad']},
    {'name': 'Long climb', 'about': 'a fall, a climb, a fall, and an open last step', 'dirs': ['down', 'up', 'down'], 'endings': ['open', 'bittersweet']},
]

data = {
    'meta': {
        'licence': 'CC BY 4.0', 'credit': "Writer's Ideabase (https://github.com/Bison1881/writers-ideabase)",
        'about': 'Lists for story ideas. A premise reads "When <incident>, <lead> must <goal> before <clock>, or lose <stake>." The conflict reads "<lead> wants to <goal>, but <opposition>." Items may carry from and to years and genres (keys of genres); no genres means any genre. Turning points carry dir (up or down) for the story shapes.',
    },
    'genres': GENRES, 'incidents': incidents, 'goals': goals, 'clocks': clocks, 'stakes': stakes, 'opposition': opposition,
    'beats': beats, 'shapes': shapes, 'twists': twists, 'themes': themes, 'titles': titles,
}
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', 'data', 'stories', 'stories.json')
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print({k: len(v) for k, v in data.items() if k != 'meta'})
