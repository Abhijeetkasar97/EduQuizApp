
import React, { useState, useEffect } from 'react';
import {
  User,
  Book,
  GraduationCap,
  Phone,
  Building,
  Award,
  Target
} from 'lucide-react';

import {
  fetchMyProfile,
  updateMyProfile
} from '../services/userService';


const INTERESTS = [
  'Web Development',
  'Frontend Development',
  'Backend Development',
  'Full Stack Development',
  'API Development',
  'Software Engineering',
  'Software Architecture',
  'Microservices',
  'Programming Languages',
  'JavaScript',
  'Python',
  'Java',
  'C / C++',
  'TypeScript',
  'Mobile Development',
  'Android Development',
  'iOS Development',
  'UI/UX Design',
  'Game Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Deep Learning',
  'Generative AI',
  'Natural Language Processing',
  'Data Science',
  'Data Analytics',
  'Cloud Computing',
  'DevOps',
  'Cloud Architecture',
  'Docker & Kubernetes',
  'CI/CD Automation',
  'Cybersecurity',
  'Networking',
  'Linux',
  'System Administration',
  'Database Management',
  'Software Testing',
  'Blockchain Technology',
  'Internet of Things (IoT)',
  'Embedded Systems'
];


function Profile({ studentId, studentData }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const [formData, setFormData] = useState({
    name: studentData?.name || '',
    email: studentData?.email || '',
    phone: '',
    institution: '',
    qualification: '',
    yearOfPassing: '',
    interests: [],
    education: ''
  });

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        setIsLoading(true);

        const user = await fetchMyProfile();
        console.log(
          'Profile interests:',
          user.profile?.interests?.length,
          user.profile?.interests
        );

        if (!active) return;

        setFormData({
          name: user.name || '',
          email: user.email || '',
          phone: user.profile?.phone || '',
          institution: user.profile?.institution || '',
          qualification: user.profile?.qualification || '',
          yearOfPassing: user.profile?.yearOfPassing || '',
          interests: Array.isArray(user.profile?.interests)
            ? [...new Set(user.profile.interests)]
            : [],
          education: user.profile?.education || ''
        });
      } catch (error) {
        console.error('Error loading profile:', error);

        if (active) {
          setStatusMessage({
            type: 'error',
            text: error.message || 'Failed to load profile.'
          });
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);

    try {
      setIsSaving(true);

      const updatedUser = await updateMyProfile({
        phone: formData.phone.trim(),
        institution: formData.institution.trim(),
        qualification: formData.qualification.trim(),
        yearOfPassing: formData.yearOfPassing,
        education: formData.education.trim(),
        interests: formData.interests
      });

      setFormData(prev => ({
        ...prev,
        name: updatedUser.name || prev.name,
        email: updatedUser.email || prev.email,
        phone: updatedUser.profile?.phone || '',
        institution: updatedUser.profile?.institution || '',
        qualification: updatedUser.profile?.qualification || '',
        yearOfPassing: updatedUser.profile?.yearOfPassing || '',
        education: updatedUser.profile?.education || '',
        interests: updatedUser.profile?.interests || []
      }));

      setIsEditing(false);

      setStatusMessage({
        type: 'success',
        text: 'Profile updated successfully!'
      });
      console.log(
        'Saved interests:',
        updatedUser.profile?.interests?.length,
        updatedUser.profile?.interests
      );
    } catch (error) {
      console.error('Error updating profile:', error);

      setStatusMessage({
        type: 'error',
        text: error.message || 'Failed to update profile. Please try again.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleInterestToggle = (interest) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  if (isLoading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-purple-500/20 text-white">
        Loading profile...
      </div>
    );
  }

  if (!isEditing) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-purple-500/20">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center">
            <User className="h-6 w-6 mr-2 text-purple-400" />
            Profile
          </h2>

          <button
            onClick={() => {
              setStatusMessage(null);
              setIsEditing(true);
            }}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
          >
            Edit Profile
          </button>
        </div>

        {statusMessage && (
          <div
            className={`mb-6 p-3 rounded-lg text-sm ${statusMessage.type === 'success'
              ? 'bg-green-500/20 text-green-300 border border-green-500/30'
              : 'bg-red-500/20 text-red-300 border border-red-500/30'
              }`}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ProfileField icon={<User />} label="Name" value={formData.name} />
            <ProfileField icon={<Book />} label="Email" value={formData.email} />
            <ProfileField icon={<Phone />} label="Phone" value={formData.phone} />
            <ProfileField icon={<Building />} label="Institution" value={formData.institution} />
            <ProfileField icon={<GraduationCap />} label="Qualification" value={formData.qualification} />
            <ProfileField icon={<Award />} label="Year of Passing" value={formData.yearOfPassing} />
          </div>

          <div className="mt-6">
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center">
              <Target className="h-5 w-5 mr-2 text-purple-400" />
              Areas of Interest
            </h3>

            <p className="text-gray-400 text-xs mb-3">
              {formData.interests.length} interests selected
            </p>

            <div className="flex flex-wrap gap-2">
              {formData.interests.length > 0 ? (
                formData.interests.map((interest) => (
                  <span
                    key={interest}
                    className="px-3 py-1 bg-purple-500/20 text-purple-200 rounded-full text-sm"
                  >
                    {interest}
                  </span>
                ))
              ) : (
                <span className="text-gray-400 text-sm">
                  No interests selected yet.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-purple-500/20">
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
        <User className="h-6 w-6 mr-2 text-purple-400" />
        Edit Profile
      </h2>

      {statusMessage && (
        <div className="mb-6 p-3 rounded-lg text-sm bg-red-500/20 text-red-300 border border-red-500/30">
          {statusMessage.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            label="Name"
            value={formData.name}
            disabled
          />

          <FormField
            label="Email"
            value={formData.email}
            disabled
          />

          <FormField
            label="Phone"
            value={formData.phone}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              phone: e.target.value
            }))}
          />

          <FormField
            label="Institution"
            value={formData.institution}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              institution: e.target.value
            }))}
          />

          <FormField
            label="Qualification"
            value={formData.qualification}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              qualification: e.target.value
            }))}
          />

          <FormField
            label="Year of Passing"
            type="number"
            value={formData.yearOfPassing}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              yearOfPassing: e.target.value
            }))}
          />
        </div>

        <div className="mt-6">
          <h3 className="text-lg font-semibold text-white mb-3">
            Areas of Interest
          </h3>

          <p className="text-gray-400 text-sm mb-3">
            Selected: {formData.interests.length} / {INTERESTS.length}
          </p>


          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {INTERESTS.map((interest) => {
              const selected = formData.interests.includes(interest);

              return (
                <label
                  key={interest}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all border ${selected
                    ? 'bg-purple-500/30 border-purple-500'
                    : 'bg-gray-700/30 border-gray-600 hover:border-purple-400'
                    }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => handleInterestToggle(interest)}
                    className="h-4 w-4 shrink-0 accent-purple-500 cursor-pointer"
                  />

                  <div className="mt-5 p-4 rounded-lg bg-gray-700/30 border border-purple-500/20">
                    <h4 className="text-white font-medium mb-3">
                      Selected Interests ({formData.interests.length})
                    </h4>

                    <div className="flex flex-wrap gap-2">
                      {formData.interests.length > 0 ? (
                        formData.interests.map((interest) => (
                          <span
                            key={interest}
                            className="px-3 py-1 rounded-full text-xs bg-purple-500/20 text-purple-200"
                          >
                            {interest}
                          </span>
                        ))
                      ) : (
                        <p className="text-gray-400 text-sm">
                          No interests selected.
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="text-sm text-white">
                    {interest}
                  </span>

                  {selected && (
                    <span className="ml-auto text-purple-300 text-xs">
                      ✓
                    </span>
                  )}
                </label>
              );
            })}
          </div>

        </div>

        <div className="flex justify-end space-x-4 mt-6">
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              setStatusMessage(null);
            }}
            disabled={isSaving}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

const ProfileField = ({ icon, label, value }) => (
  <div className="bg-gray-700/30 p-4 rounded-lg">
    <div className="flex items-center text-gray-400 mb-1">
      {React.cloneElement(icon, { className: "h-4 w-4 mr-2" })}
      <span className="text-sm">{label}</span>
    </div>
    <div className="text-white">{value || '-'}</div>
  </div>
);

const FormField = ({
  label,
  value,
  onChange,
  type = "text",
  disabled = false
}) => (
  <div>
    <label className="block text-sm font-medium text-gray-400 mb-1">
      {label}
    </label>

    <input
      type={type}
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`w-full px-3 py-2 bg-gray-700/30 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent ${disabled ? 'opacity-50 cursor-not-allowed' : ''
        }`}
    />
  </div>
);

export default Profile;
