"use client";
import { useState } from "react";
import styled from "styled-components";
import Modal from "UIcomponents/modal/modal";
import MarkdownReader from "UIcomponents/markdown/reader";
import { JudgeView } from "types/groupTypes";
import {
  DEFAULT_JUDGE_TITLE,
  JUDGE_DISPLAY_NAME_MAX,
  JUDGE_DISPLAY_TITLE_MAX,
  JUDGE_FOCUS_LABELS,
  TEAM_LINK_KEYS,
  TEAM_LINK_LABELS,
  rubricForProject,
} from "constants/groupWork";
import {
  setJudgeShowcaseConsent,
  submitJudgeEvaluation,
} from "serverActions/groups/judgeActions";
import {
  PageContainer,
  PageHeader,
  PageTitle,
  SectionTitle,
  MutedText,
  Card,
  ChipRow,
  SelectableChip,
  ExternalLink,
  LinksRow,
  Pill,
  Message,
  SecondaryButton,
  Label,
  Input,
} from "../../LMS/groups/styles";
import { BriefLaunch } from "../../projects/components/BriefLaunch";
import { TeamEvalForm } from "../../LMS/groups/[id]/components/TeamEvalForm";

const ConsentCard = styled(Card)`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const ConsentRow = styled.label`
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  font-size: var(--text-sm);
  cursor: pointer;
`;

/** Name and title side by side, under the text of the consent box. */
const IdentityForm = styled.form`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: 0.75rem;
  align-items: end;
  padding-left: 1.6rem;

  @media (max-width: 560px) {
    padding-left: 0;
  }
`;

const IdentityFooter = styled.div`
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  font-size: var(--text-sm);
`;

const Wrapper = styled.div`
  max-width: 1000px;
  margin: 0 auto;
  padding: 2rem 1rem;
`;

const TeamLayout = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

export const JudgeViewPage = ({
  view,
  token,
}: {
  view: JudgeView;
  token: string;
}) => {
  const { project, teams, judge } = view;
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(
    teams[0]?._id ?? null
  );
  const selectedTeam = teams.find((team) => team._id === selectedTeamId);
  const [nameConsent, setNameConsent] = useState(judge.showcaseNameConsent);
  const [consentMessage, setConsentMessage] = useState<string | null>(null);
  // What they go by. It starts from what we have — the name they were invited
  // under and the plain "industry judge" — and is theirs to change.
  const [saved, setSaved] = useState({
    name: judge.displayName || judge.name,
    title: judge.displayTitle || DEFAULT_JUDGE_TITLE,
  });
  const [displayName, setDisplayName] = useState(saved.name);
  const [displayTitle, setDisplayTitle] = useState(saved.title);
  const [savingIdentity, setSavingIdentity] = useState(false);

  const typed = {
    name: displayName.trim() || judge.name,
    title: displayTitle.trim() || DEFAULT_JUDGE_TITLE,
  };
  const identityChanged =
    typed.name !== saved.name || typed.title !== saved.title;
  const shownName = nameConsent ? saved.name : judge.name;

  const toggleNameConsent = async (allow: boolean) => {
    setNameConsent(allow);
    setConsentMessage(null);
    const result = await setJudgeShowcaseConsent({ token, allow });
    if (result.success) {
      setConsentMessage(result.message ?? null);
    } else {
      // Put the checkbox back where it was rather than showing an answer that
      // was never stored.
      setNameConsent(!allow);
      setConsentMessage(result.message);
    }
  };

  const saveIdentity = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingIdentity(true);
    setConsentMessage(null);
    // A value left at its default is stored as empty, so it keeps following
    // the invitation rather than freezing a copy of it.
    const result = await setJudgeShowcaseConsent({
      token,
      allow: true,
      displayName: typed.name === judge.name ? "" : typed.name,
      displayTitle: typed.title === DEFAULT_JUDGE_TITLE ? "" : typed.title,
    });
    setSavingIdentity(false);
    if (result.success) {
      setSaved(typed);
      setDisplayName(typed.name);
      setDisplayTitle(typed.title);
      setConsentMessage(`Saved — you will appear as ${typed.name}, ${typed.title}`);
    } else {
      setConsentMessage(result.message);
    }
  };

  return (
    <Wrapper>
      <PageContainer>
        <PageHeader>
          <div>
            <PageTitle>{project.title}</PageTitle>
            <MutedText>
              Welcome, {shownName} — you are judging:{" "}
              {JUDGE_FOCUS_LABELS[judge.focus]}. Your grades weigh like teacher
              grades.
            </MutedText>
          </div>
          {/* The brief the students worked from — judges score against it, so
              it is one click away rather than taking up the scoring page. It
              is the students' own brief page, not a second copy of the text;
              only a module without one falls back to the description, which
              is what the students get then too. */}
          {project.brief ? (
            <BriefLaunch
              project={{ ...project, brief: project.brief }}
              publicUrl={
                project.briefPublic ? `/projects/${project.brief.slug}` : null
              }
              renderTrigger={(open, ref) => (
                <SecondaryButton type="button" ref={ref} onClick={open}>
                  Project brief
                </SecondaryButton>
              )}
            />
          ) : project.description ? (
            <Modal
              size="lg"
              modalTrigger={
                <SecondaryButton type="button">Project brief</SecondaryButton>
              }
              modalContent={
                <MarkdownReader>{project.description}</MarkdownReader>
              }
            />
          ) : null}
        </PageHeader>

        <ConsentCard>
          <ConsentRow>
            <input
              type="checkbox"
              checked={nameConsent}
              onChange={(event) => toggleNameConsent(event.target.checked)}
            />
            <span>
              <strong>May we use your name?</strong> Teams can choose a few
              comments from their feedback to show on their public project
              page. Tick this and yours will be signed{" "}
              <em>
                {saved.name}, {saved.title}
              </em>{" "}
              — feedback from a named professional makes the showcase far more
              trustworthy for the people who read it — and you can choose the
              name and title shown. Leave it unticked and your comments appear
              as <em>An industry judge</em>. Scores are never published, and
              you can change this at any time.
            </span>
          </ConsentRow>
          {nameConsent && (
            <IdentityForm onSubmit={saveIdentity}>
              <Label>
                Name to show
                <Input
                  value={displayName}
                  maxLength={JUDGE_DISPLAY_NAME_MAX}
                  placeholder={judge.name}
                  onChange={(event) => setDisplayName(event.target.value)}
                />
              </Label>
              <Label>
                Title to show
                <Input
                  value={displayTitle}
                  maxLength={JUDGE_DISPLAY_TITLE_MAX}
                  placeholder={DEFAULT_JUDGE_TITLE}
                  onChange={(event) => setDisplayTitle(event.target.value)}
                />
              </Label>
              <IdentityFooter>
                <SecondaryButton
                  type="submit"
                  disabled={savingIdentity || !identityChanged}
                >
                  {savingIdentity ? "Saving…" : "Save name and title"}
                </SecondaryButton>
                <MutedText as="span">
                  Shown as{" "}
                  <strong>
                    {typed.name}, {typed.title}
                  </strong>{" "}
                  to the teams, the teachers and on published quotes.
                </MutedText>
              </IdentityFooter>
            </IdentityForm>
          )}
          {consentMessage && <Message>{consentMessage}</Message>}
        </ConsentCard>

        <SectionTitle>Pick a team</SectionTitle>
        <ChipRow>
          {teams.map((team) => {
            const done = (view.myEvaluations[team._id]?.length ?? 0) > 0;
            return (
              <SelectableChip
                key={team._id}
                type="button"
                $selected={selectedTeamId === team._id}
                onClick={() => setSelectedTeamId(team._id)}
              >
                {team.name}
                {done ? " ✓" : ""}
              </SelectableChip>
            );
          })}
        </ChipRow>

        {teams.length === 0 && (
          <MutedText>No teams have been set up yet.</MutedText>
        )}

        {selectedTeam && (
          <TeamLayout>
            <Card>
              <SectionTitle>
                {selectedTeam.projectName || selectedTeam.name}
              </SectionTitle>
              {selectedTeam.projectDescription && (
                <MutedText>{selectedTeam.projectDescription}</MutedText>
              )}
              <LinksRow>
                {TEAM_LINK_KEYS.filter((key) => selectedTeam.links[key]).map(
                  (key) => (
                    <ExternalLink
                      key={key}
                      href={selectedTeam.links[key]}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {TEAM_LINK_LABELS[key]} ↗
                    </ExternalLink>
                  )
                )}
                {TEAM_LINK_KEYS.every((key) => !selectedTeam.links[key]) && (
                  <MutedText>
                    This team has not submitted any links yet.
                  </MutedText>
                )}
              </LinksRow>
              <ChipRow>
                {selectedTeam.members.map((member) => (
                  <Pill key={member._id}>{member.name}</Pill>
                ))}
              </ChipRow>
            </Card>

            <TeamEvalForm
              key={selectedTeam._id}
              heading={`Evaluate ${selectedTeam.name}`}
              rubric={rubricForProject(project.rubric)}
              existing={view.myEvaluations[selectedTeam._id] || []}
              focus={judge.focus}
              draftKey={`judge:${token}:${selectedTeam._id}`}
              onSubmit={(data) =>
                submitJudgeEvaluation({
                  token,
                  teamId: selectedTeam._id,
                  ...data,
                })
              }
            />
          </TeamLayout>
        )}
      </PageContainer>
    </Wrapper>
  );
};
