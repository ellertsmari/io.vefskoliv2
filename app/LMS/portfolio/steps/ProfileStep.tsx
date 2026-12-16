"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageUploadField } from "UIcomponents/imageUpload/ImageUploadField";
import styles from "./ProfileStep.module.css";

import type { PortfolioContent } from "types/portfolioTypes";

export type ProfileProps = {
  profile: PortfolioContent["profile"];
  availability: PortfolioContent["availability"];
  updateProfile: (changes: Partial<PortfolioContent["profile"]>) => void;
  updateAvailability: (changes: Partial<PortfolioContent["availability"]>) => void;
};

export default function ProfileStep({ profile, availability, updateProfile, updateAvailability }: ProfileProps) {
  const name = profile.name;
  function setName(value: string) { updateProfile({ name: value }); }
  const headline = profile.headline;
  function setHeadline(value: string) { updateProfile({ headline: value }); }
  const tagline = profile.tagline;
  function setTagline(value: string) { updateProfile({ tagline: value }); }
  const about = profile.about;
  function setAbout(value: string) { updateProfile({ about: value }); }
  const aboutWordCount = (about.match(/\S+/g) || []).length;

  function updateAbout(text: string) {
    if ((text.match(/\S+/g) || []).length <= 1000) {
      setAbout(text);
    }
  }
  const photoUrl = profile.photoUrl ?? "";
  function setPhotoUrl(value: string) { updateProfile({ photoUrl: value || null }); }
  const location = profile.location;
  function setLocation(value: string) { updateProfile({ location: value }); }
  const languages = profile.languages;
  function setLanguages(value: string[]) { updateProfile({ languages: value }); }
  const [newLanguage, setNewLanguage] = useState("");
  const skills = profile.skills;
  function setSkills(value: string[]) { updateProfile({ skills: value }); }
  const [newSkill, setNewSkill] = useState("");
  const openToInternships = availability.openToInternships;
  function setOpenToInternships(value: boolean) { updateAvailability({ openToInternships: value }); }
  const availableFrom = new Date(availability.availableFrom).toISOString().slice(0, 7);
  function setAvailableFrom(value: string) {
    if (value) updateAvailability({ availableFrom: new Date(value + "-01T00:00:00Z") });
  }
  const lookingFor = availability.lookingFor;
  function setLookingFor(value: string) { updateAvailability({ lookingFor: value }); }

  function addSkill() {
    const skill = newSkill.trim();
    if (skill && !skills.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      setSkills([...skills, skill]);
    }
    setNewSkill("");
  }

  function removeSkill(skill: string) {
    setSkills(skills.filter((item) => item !== skill));
  }

  function addLanguage() {
    const language = newLanguage.trim();
    if (language && !languages.some((item) => item.toLowerCase() === language.toLowerCase())) {
      setLanguages([...languages, language]);
    }
    setNewLanguage("");
  }

  function removeLanguage(language: string) {
    setLanguages(languages.filter((item) => item !== language));
  }

  return (
    <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
      <div className={styles.photoRow}>
        <div className={styles.photoBox}>
          {photoUrl ? <Image src={photoUrl} alt="Profile photo preview" width={64} height={64} unoptimized /> : <span aria-hidden="true">▧</span>}
        </div>
        <ImageUploadField
          id="portfolioPhoto"
          prefix="portfolio-profile"
          label="Profile photo"
          description="JPG or PNG · square images work best"
          value={photoUrl}
          onChange={setPhotoUrl}
        />
      </div>

      <label className={styles.field}>
        <span>Name</span>
        <input id="portfolio-profile-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" />
      </label>

      <div className={styles.twoColumns}>
        <label className={styles.field}>
          <span>Role / headline</span>
          <input value={headline} onChange={(event) => setHeadline(event.target.value)} placeholder="Frontend developer" />
        </label>
        <label className={styles.field}>
          <span>Second line</span>
          <input value={tagline} onChange={(event) => setTagline(event.target.value)} placeholder="Creative thinker" />
        </label>
      </div>

      <label className={styles.field}>
        <span>About me</span>
        <textarea rows={7} value={about} onChange={(event) => updateAbout(event.target.value)} placeholder="Who you are, what you enjoy building and what you're looking for next." />
        <small>{aboutWordCount} / 1000 words</small>
      </label>

      <div className={styles.availability}>
        <label className={styles.switchRow}>
          <span>
            <strong>Open to internships</strong>
            <small>Show an availability badge on your portfolio</small>
          </span>
          <input type="checkbox" checked={openToInternships} onChange={(event) => setOpenToInternships(event.target.checked)} />
        </label>

        {openToInternships && (
          <>
            <label className={styles.field}>
              <span>Available from</span>
              <input type="month" value={availableFrom} onChange={(event) => setAvailableFrom(event.target.value)} />
            </label>
            <label className={styles.field}>
              <span>Looking for</span>
              <input value={lookingFor} onChange={(event) => setLookingFor(event.target.value)} placeholder="Frontend / UI internship" />
            </label>
          </>
        )}
      </div>

      <label className={styles.field}>
        <span>Location</span>
        <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Reykjavík · remote" />
      </label>

      <div className={styles.field}>
        <span>Skills</span>
        <div className={styles.skills}>
          {skills.map((skill) => (
            <button type="button" key={skill} onClick={() => removeSkill(skill)} aria-label={`Remove ${skill}`}>
              {skill} ×
            </button>
          ))}
        </div>
        <div className={styles.skillInput}>
          <input aria-label="New skill" value={newSkill} onChange={(event) => setNewSkill(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addSkill(); } }} placeholder="Add a skill" />
          <button type="button" onClick={addSkill}>+ Add</button>
        </div>
        <small>Choose your technologies, or type your own.</small>
      </div>

      <div className={styles.field}>
        <span>Languages</span>
        <div className={styles.skills}>
          {languages.map((language) => (
            <button type="button" key={language} onClick={() => removeLanguage(language)} aria-label={`Remove language ${language}`}>
              {language} ×
            </button>
          ))}
        </div>
        <div className={styles.skillInput}>
          <input aria-label="New language" value={newLanguage} onChange={(event) => setNewLanguage(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addLanguage(); } }} placeholder="e.g. Icelandic" />
          <button type="button" onClick={addLanguage}>+ Add language</button>
        </div>
      </div>

      <p className={styles.draftNote}>Your changes are saved in your draft.</p>
    </form>
  );
}
