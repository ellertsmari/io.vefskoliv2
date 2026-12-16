import React, { useState, useActionState, startTransition } from "react";
import { returnFieldsFor } from "utils/returnFields";
import { ExtendedGuideInfo } from "types/guideTypes";
import { ReviewDocument, GradedReviewDocument } from "models/review";
import { returnGrade } from "serverActions/returnGrade";
import {
  reviewGradeMeaning,
  reviewGradeOutcome,
  suggestReviewGrade,
} from "constants/peerReview";
import MarkdownReader from "UIcomponents/markdown/reader";
import {
  ModalWrapper,
  ModalContent,
  LeftColumn,
  RightColumn,
  ModalHeader,
  ModalTitle,
  Section,
  SectionTitle,
  ReviewCard,
  ReviewHeader,
  VoteBadge,
  GradeBadge,
  ReviewComment,
  EmptyState,
  ReturnCard,
  ReturnHeader,
  ProjectName,
  LinkRow,
  ProjectLink,
  ReturnPicture,
  DateInfo,
  ReturnComment,
  GradeAdjustmentContainer,
  GradeAdjustmentHeader,
  GradeAdjustmentTitle,
  GradeSlider,
  GradeDisplay,
  GradeValue,
  GradeTooltip,
  SaveGradeButton,
  EditButton,
} from "./styles.ReviewDetailsModal";
import { ModuleBadge } from "./styles.ReportsPage";

interface GradeAdjustmentProps {
  review: ReviewDocument;
  currentGrade?: number | null;
  onGradeUpdated?: (reviewId: string, newGrade: number) => void;
}

const GradeAdjustment = ({ review, currentGrade, onGradeUpdated }: GradeAdjustmentProps) => {
  const [isEditing, setIsEditing] = useState(false);
  // An ungraded review starts where the grading queue starts it.
  const suggestedGrade = suggestReviewGrade(review.comment);
  const [tempGrade, setTempGrade] = useState(currentGrade ?? suggestedGrade);
  const [savedGrade, setSavedGrade] = useState(currentGrade);
  const [state, formAction, isPending] = useActionState(returnGrade, undefined);

  const handleGradeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newGrade = parseInt(e.target.value);
    setTempGrade(newGrade);
  };

  const handleSaveGrade = () => {
    startTransition(() => {
      formAction({
        grade: tempGrade,
        reviewId: review._id.toString()
      });
    });
  };

  // Handle the action state changes
  React.useEffect(() => {
    if (state?.success) {
      setIsEditing(false);
      setSavedGrade(tempGrade);
      // Notify parent component of the grade update
      onGradeUpdated?.(review._id.toString(), tempGrade);
    } else if (state && !state.success) {
      console.error('Failed to save grade:', state);
      alert('Failed to save grade. Please try again.');
    }
  }, [state, tempGrade, review._id, onGradeUpdated]);

  const displayGrade = savedGrade ?? tempGrade;

  if (!isEditing && (savedGrade === null || savedGrade === undefined)) {
    return (
      <EditButton onClick={() => setIsEditing(true)}>
        Add Grade
      </EditButton>
    );
  }

  if (!isEditing) {
    return (
      <GradeAdjustmentContainer>
        <GradeAdjustmentHeader>
          <GradeAdjustmentTitle>Teacher Grade</GradeAdjustmentTitle>
          <EditButton onClick={() => setIsEditing(true)}>
            Adjust
          </EditButton>
        </GradeAdjustmentHeader>
        <GradeDisplay>
          <GradeValue>Grade: {displayGrade}/10</GradeValue>
        </GradeDisplay>
        <GradeTooltip>
          {reviewGradeMeaning(displayGrade)}
        </GradeTooltip>
      </GradeAdjustmentContainer>
    );
  }

  return (
    <GradeAdjustmentContainer>
      <GradeAdjustmentHeader>
        <GradeAdjustmentTitle>Adjust Grade</GradeAdjustmentTitle>
      </GradeAdjustmentHeader>
      <GradeDisplay>
        <GradeValue>Grade: {tempGrade}/10</GradeValue>
      </GradeDisplay>
      <GradeSlider
        type="range"
        min="1"
        max="10"
        value={tempGrade}
        onChange={handleGradeChange}
      />
      <GradeTooltip>
        {reviewGradeMeaning(tempGrade)}
        <br />
        {reviewGradeOutcome(tempGrade)}
      </GradeTooltip>
      <div>
        <SaveGradeButton
          onClick={handleSaveGrade}
          disabled={isPending}
        >
          {isPending ? 'Saving...' : 'Save Grade'}
        </SaveGradeButton>
        <EditButton
          onClick={() => {
            setIsEditing(false);
            setTempGrade(savedGrade ?? suggestedGrade);
          }}
          style={{ marginLeft: '0.5rem' }}
        >
          Cancel
        </EditButton>
      </div>
    </GradeAdjustmentContainer>
  );
};

interface ReviewDetailsModalProps {
  guide: ExtendedGuideInfo;
  studentName: string;
}

export const ReviewDetailsModal = ({ guide, studentName }: ReviewDetailsModalProps) => {
  const reviewsReceived = guide.reviewsReceived || [];
  const reviewsGiven = guide.reviewsGiven || [];
  const gradesGiven = guide.gradesGiven || [];
  const studentReturns = guide.returnsSubmitted || [];

  return (
    <ModalWrapper>
      <ModalHeader>
        <ModuleBadge>Module {guide.module.number}</ModuleBadge>
        <ModalTitle>{guide.title}</ModalTitle>
        <p style={{ margin: 0, color: 'var(--primary-black-60)' }}>
          Review details for {studentName}
        </p>
      </ModalHeader>

      <ModalContent>
        <LeftColumn>
          {/* Reviews Received Section */}
          <Section>
            <SectionTitle>Reviews Received ({reviewsReceived.length})</SectionTitle>
            {reviewsReceived.length > 0 ? (
              reviewsReceived.map((review: ReviewDocument, index: number) => (
                <ReviewCard key={review._id.toString()}>
                  <ReviewHeader>
                    <VoteBadge vote={review.vote}>{review.vote}</VoteBadge>
                    {review.grade && <GradeBadge>Grade: {review.grade}</GradeBadge>}
                  </ReviewHeader>
                  <ReviewComment>
                    <MarkdownReader>{review.comment}</MarkdownReader>
                  </ReviewComment>
                  <GradeAdjustment 
                    review={review} 
                    currentGrade={review.grade} 
                  />
                </ReviewCard>
              ))
            ) : (
              <EmptyState>No reviews received for this guide</EmptyState>
            )}
          </Section>

          {/* Reviews Given Section */}
          <Section>
            <SectionTitle>Reviews Given ({reviewsGiven.length})</SectionTitle>
            {reviewsGiven.length > 0 ? (
              reviewsGiven.map((review: ReviewDocument, index: number) => {
                // Find corresponding grade given by this student
                const gradeGiven = gradesGiven.find((grade: GradedReviewDocument) => 
                  grade._id.toString() === review._id.toString()
                );
                
                // Find corresponding grade received for this feedback
                const gradeReceived = guide.gradesReceived.find((grade: GradedReviewDocument) => 
                  grade._id.toString() === review._id.toString()
                );
                
                return (
                  <ReviewCard key={review._id.toString()}>
                    <ReviewHeader>
                      <VoteBadge vote={review.vote}>{review.vote}</VoteBadge>
                      <div>
                        {gradeGiven && <GradeBadge>Grade Given: {gradeGiven.grade}</GradeBadge>}
                        {gradeReceived && <GradeBadge style={{ backgroundColor: 'var(--error-success-100)' }}>Grade Received: {gradeReceived.grade}</GradeBadge>}
                      </div>
                    </ReviewHeader>
                    <ReviewComment>
                    <MarkdownReader>{review.comment}</MarkdownReader>
                  </ReviewComment>
                    <GradeAdjustment 
                      review={review} 
                      currentGrade={gradeReceived?.grade} 
                    />
                  </ReviewCard>
                );
              })
            ) : (
              <EmptyState>No reviews given for this guide</EmptyState>
            )}
          </Section>
        </LeftColumn>

        <RightColumn>
          {/* Student Returns Section */}
          <Section>
            <SectionTitle>Student Returns ({studentReturns.length})</SectionTitle>
            {studentReturns.length > 0 ? (
              studentReturns.map((returnDoc, index: number) => (
                <ReturnCard key={returnDoc._id.toString()}>
                  <ReturnHeader>
                    <ProjectName>{returnDoc.projectName}</ProjectName>
                    <LinkRow>
                      <ProjectLink href={returnDoc.projectUrl} target="_blank" rel="noopener noreferrer">
                        {returnFieldsFor(guide).projectUrl.label}
                      </ProjectLink>
                      <ProjectLink href={returnDoc.liveVersion} target="_blank" rel="noopener noreferrer">
                        {returnFieldsFor(guide).liveVersion.label}
                      </ProjectLink>
                      {returnDoc.pictureUrl &&
                        (returnDoc.pictureUrl.startsWith("data:") ? (
                          <ReturnPicture
                            src={returnDoc.pictureUrl}
                            alt="Project picture"
                          />
                        ) : (
                          <ProjectLink href={returnDoc.pictureUrl} target="_blank" rel="noopener noreferrer">
                            Picture
                          </ProjectLink>
                        ))}
                    </LinkRow>
                    <DateInfo>
                      Submitted: {new Date(returnDoc.createdAt).toLocaleDateString()}
                    </DateInfo>
                  </ReturnHeader>
                  <ReturnComment>
                    <MarkdownReader>{returnDoc.comment}</MarkdownReader>
                  </ReturnComment>
                </ReturnCard>
              ))
            ) : (
              <EmptyState>No returns submitted for this guide</EmptyState>
            )}
          </Section>
        </RightColumn>
      </ModalContent>
    </ModalWrapper>
  );
};