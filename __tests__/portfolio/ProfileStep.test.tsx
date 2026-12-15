import { useState } from "react";
import { mockLocalDraft } from "../../app/utils/portfolio/mockPortfolio";
import { fireEvent, render, screen } from "@testing-library/react";
import ProfileStep from "../../app/LMS/portfolio/steps/ProfileStep";

jest.mock("UIcomponents/imageUpload/ImageUploadField", () => ({
  ImageUploadField: ({ onChange }: { onChange: (value: string) => void }) => <div>Profile photo upload<button onClick={() => onChange("")}>Remove photo</button></div>,
}));

function ControlledProfile() {
  const [profile, setProfile] = useState({ ...mockLocalDraft.content.profile, name: "", headline: "", tagline: "", about: "", photoUrl: null, skills: [], languages: [] } as typeof mockLocalDraft.content.profile);
  const [availability, setAvailability] = useState({ ...mockLocalDraft.content.availability, openToInternships: false });
  return <ProfileStep profile={profile} availability={availability} updateProfile={(changes) => setProfile((previous) => ({ ...previous, ...changes }))} updateAvailability={(changes) => setAvailability((previous) => ({ ...previous, ...changes }))} />;
}

describe("Profile step", () => {
  test("removing a photo saves null", () => {
    const updateProfile = jest.fn();
    render(<ProfileStep profile={mockLocalDraft.content.profile} availability={mockLocalDraft.content.availability} updateProfile={updateProfile} updateAvailability={jest.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove photo" }));
    expect(updateProfile).toHaveBeenCalledWith({ photoUrl: null });
  });

  test("shows fields and example information", () => {
    render(<ControlledProfile />);
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Role / headline")).toBeInTheDocument();
    expect(screen.getByLabelText("Second line")).toBeInTheDocument();
    expect(screen.getByLabelText(/About me/)).toBeInTheDocument();
    expect(screen.getByLabelText("Location")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "New language" })).toBeInTheDocument();
    expect(screen.getByText("Profile photo upload")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Open to internships/ }));
    expect(screen.getByLabelText("Available from")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Open to internships/ }));
    expect(screen.queryByLabelText("Available from")).not.toBeInTheDocument();
  });

  test("limits About Me to 1000 words", () => {
    render(<ControlledProfile />);
    const about = screen.getByLabelText(/About me/) as HTMLTextAreaElement;
    fireEvent.change(about, { target: { value: "hello ".repeat(1000) } });
    expect(screen.getByText("1000 / 1000 words")).toBeInTheDocument();
    fireEvent.change(about, { target: { value: "hello ".repeat(1001) } });
    expect(about.value.trim().split(/\s+/)).toHaveLength(1000);
  });

  test("adds and removes languages without duplicates", () => {
    render(<ControlledProfile />);
    const language = screen.getByRole("textbox", { name: "New language" });
    const add = screen.getByRole("button", { name: "+ Add language" });
    fireEvent.change(language, { target: { value: "English" } });
    fireEvent.click(add);
    fireEvent.change(language, { target: { value: "english" } });
    fireEvent.click(add);
    expect(screen.getAllByRole("button", { name: "Remove language English" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Remove language English" }));
    expect(screen.queryByRole("button", { name: "Remove language English" })).not.toBeInTheDocument();
  });

  test("adds and removes skills without duplicates", () => {
    render(<ControlledProfile />);
    const skill = screen.getByRole("textbox", { name: "New skill" });
    const add = screen.getByRole("button", { name: "+ Add" });
    fireEvent.change(skill, { target: { value: "React" } });
    fireEvent.click(add);
    fireEvent.change(skill, { target: { value: "react" } });
    fireEvent.click(add);
    expect(screen.getAllByRole("button", { name: "Remove React" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Remove React" }));
    expect(screen.queryByRole("button", { name: "Remove React" })).not.toBeInTheDocument();
  });
});
