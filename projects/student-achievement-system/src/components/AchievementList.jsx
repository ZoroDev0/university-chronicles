import AchievementCard from './AchievementCard.jsx';

function AchievementList({ achievements, onDelete }) {
  return (
    <div className="achievement-grid">
      {achievements.map((achievement) => (
        <AchievementCard
          key={achievement.id}
          achievement={achievement}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

export default AchievementList;
