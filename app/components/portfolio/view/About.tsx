import type { PortfolioContent } from "types/portfolioTypes";
import { formatMonth } from "./formatMonth";
import {
    AboutHeading,
    AboutSection,
    AboutText,
    Fact,
    FactLabel,
    Facts,
    SkillCard,
    SkillCardList,
    SkillCardTitle,
    SkillGroups,
    FactValue,
    SkillsHeading,
} from "./Style";

/* Turns a skill into a simple key, so different spellings match:
   "React.js" → "react", "HTML5" → "html", "Photoshop CC" → "photoshop".
   Only used for grouping; the page shows the skill as written. */
const normalize = (skill: string): string => {
    const key = skill
        .toLowerCase()
        .replace(/[^a-z0-9#+]/g, "")
        .replace(/(cc|\d+)$/, "");
    return key.length > 2 ? key.replace(/js$/, "") : key;
};

// Keys as normalize() makes them: no dots, spaces or versions ("next.js" → "next").
const SKILL_GROUPS = [
    {
        title: "Core Frontend",
        skills: ["html", "css", "javascript", "js", "typescript", "ts", "sass", "scss", "tailwind", "tailwindcss", "bootstrap"],
    },
    {
        title: "Frameworks",
        skills: ["react", "reactnative", "next", "vue", "nuxt", "angular", "svelte", "redux", "jquery", "three", "node", "express"],
    },
    {
        title: "Tools & Design",
        skills: [
            "git", "github", "gitlab", "vscode", "npm", "yarn", "vite", "webpack", "jest", "vercel",
            "figma", "photoshop", "adobephotoshop", "illustrator", "adobeillustrator", "xd", "adobexd", "canva",
            "ui", "ux", "uiux", "uidesign", "uxdesign", "wordpress",
        ],
    },
];

const groupSkills = (skills: string[]) => {
    const groups = SKILL_GROUPS.map((group) => ({
        title: group.title,
        items: skills.filter((skill) => group.skills.includes(normalize(skill))),
    }));
    const known = groups.flatMap((group) => group.items);
    const other = skills.filter((skill) => !known.includes(skill));
    return [...groups, { title: "Other", items: other }].filter((group) => group.items.length > 0);
};

type Props = {
    profile: PortfolioContent["profile"];
    availability: PortfolioContent["availability"];
};

export const About = ({ profile, availability }: Props) => {
    // An empty line in the builder starts a new paragraph.
    const paragraphs = profile.about
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

    // Only filled-in facts are shown. "Looking for" and "Available" belong to
    // the internship badge, so they hide together with it.
    const facts = [
        availability.openToInternships && {
            label: "Looking for",
            value: availability.lookingFor.trim(),
        },
        availability.openToInternships && {
            label: "Available",
            value: `From ${formatMonth(availability.availableFrom)}`,
        },
        { label: "Based in", value: profile.location.trim() },
        { label: "Languages", value: profile.languages.join(" · ") },
    ].filter((fact): fact is { label: string; value: string } => Boolean(fact && fact.value));

    return (
        <>
            {paragraphs.length > 0 && (
                <AboutSection aria-labelledby="about-heading">
                    <AboutHeading id="about-heading">About me</AboutHeading>
                    <AboutText>
                        {paragraphs.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                        ))}
                    </AboutText>
                </AboutSection>
            )}

            {facts.length > 0 && (
                <Facts>
                    {facts.map((fact) => (
                        <Fact key={fact.label}>
                            <FactLabel>{fact.label}</FactLabel>
                            <FactValue>{fact.value}</FactValue>
                        </Fact>
                    ))}
                </Facts>
            )}

            {profile.skills.length > 0 && (
                <AboutSection aria-labelledby="skills-heading">
                    <SkillsHeading id="skills-heading">Skills &amp; Technologies</SkillsHeading>
                    <SkillGroups>
                        {groupSkills(profile.skills).map((group) => (
                            <SkillCard key={group.title}>
                                <SkillCardTitle>{group.title}</SkillCardTitle>
                                <SkillCardList>{group.items.join(", ")}</SkillCardList>
                            </SkillCard>
                        ))}
                    </SkillGroups>
                </AboutSection>
            )}
        </>
    );
};