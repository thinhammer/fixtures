Name:           fixtures
Version:        %{widgets_version}
Release:        1%{?dist}
Summary:        %{package_description}
License:        MIT
URL:            https://github.com/thinhammer/fixtures
Source0:        %{url}/releases/download/%{version}/%{source_prefix}-%{version}.tar.gz
BuildArch:      noarch
BuildRequires:  jq
Requires:       plasma-workspace >= 6
Requires:       plasma5support
Requires:       python3
Requires:       jq
Requires:       libnotify
Requires:       upower
Provides:       jc372-widgets = %{version}-%{release}
Obsoletes:      jc372-widgets < %{version}-%{release}
Conflicts:      %{other_package}
Obsoletes:      %{other_package}

%description
%{package_description}.

%prep
%autosetup -n %{source_prefix}-%{version}

%install
bash packaging/install-files.sh "%{buildroot}"

%files
%license LICENSE
/usr/share/plasma/plasmoids/com.github.jc372.*
