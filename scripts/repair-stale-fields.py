from pathlib import Path

def edit(file, old, new):
    path = Path(file)
    text = path.read_text(encoding='utf8')
    if old not in text:
        if new in text:
            return
        raise ValueError(f'Missing expected text in {file}: {old}')
    path.write_text(text.replace(old, new), encoding='utf8')

for file in ['src/features/community/pages/CommunityHubPage.tsx', 'src/features/community/pages/StudyRoomWorkspacePage.tsx']:
    path = Path(file)
    text = path.read_text(encoding='utf8')
    import re
    text = re.sub(r'(\w+)\.userAId === \w+(?:\?\.)?\.id \? \1\.userBDisplayName : \1\.userADisplayName', r'\1.friendDisplayName', text)
    path.write_text(text, encoding='utf8')

edit('src/features/dashboard/components/DashboardWelcomeBanner.tsx', "ease: 'easeInOut',", "ease: 'easeInOut' as const,")
edit('src/features/dashboard/components/DashboardWelcomeBanner.tsx', 'help.dashboard.title', 'contextHelp.dashboard.title')
edit('src/features/dashboard/components/DashboardWelcomeBanner.tsx', 'help.dashboard.content', 'contextHelp.dashboard.content')
edit('src/store/useTimetableStore.ts', 'target.masterId', 'target.masterBlockId')
for file in ['src/features/gamification/pages/StudentProfilePage.tsx', 'src/services/admin/adminUserRepository.ts']:
    path = Path(file)
    text = path.read_text(encoding='utf8')
    text = re.sub(r'!(\w+)\.isArchived', r'\1.isActive', text)
    path.write_text(text, encoding='utf8')
edit('src/services/repositories/local/localSubjectRepository.ts', 'starterById.get(replacementTopicId)', 'starterById.get(replacementTopicId.replacementTopicId)')
edit('src/services/questionBank/approvedCurriculum.ts', '  topicId: string,\n  nameEn:', '  _topicId: string,\n  nameEn:')
edit('src/features/progress/components/ProgressSubjectGrid.tsx', "subject.colorKey === 'mint' ||\n    subject.colorKey === 'emerald'", "subject.colorKey === 'mint'")
for file in ['src/services/sync/remotePullService.ts', 'src/services/sync/localToRemoteReconciler.ts']:
    path = Path(file)
    text = path.read_text(encoding='utf8').replace("educationStage !== 'aspirant'", "educationStage !== 'other'")
    text = text.replace('profile.personalMotivation', 'profile.goals.personalMotivation')
    text = text.replace('profile.examinations?.selectedExamIds?.length', 'profile.examinations?.length')
    path.write_text(text, encoding='utf8')
